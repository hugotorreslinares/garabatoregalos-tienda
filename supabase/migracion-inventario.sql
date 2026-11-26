-- Inventario, reservas y registro de pagos. Ejecutar después de migracion-variantes.sql.
-- stock null = no se controla inventario. 0 = agotado.
-- Con variantes, el stock vive en productos.variantes[].stock; productos.stock se ignora.

alter table productos add column stock int check (stock is null or stock >= 0);
alter table pedido_items add column variante text not null default '';

-- Crea pedido e items en una sola transacción. Bloquea cada producto para que dos compras
-- simultáneas no tomen la misma unidad. Cuenta como reservado lo de pedidos pendientes de los últimos 30 minutos.
-- Solo lo llama el servidor con la service role.
create or replace function public.crear_pedido(
  p_user_id text,
  p_referencia text,
  p_total numeric,
  p_lineas jsonb
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pedido_id bigint;
  v_linea jsonb;
  v_producto public.productos%rowtype;
  v_cantidad int;
  v_stock int;
  v_reservado int;
begin
  insert into public.pedidos (user_id, total, referencia, estado)
  values (p_user_id, p_total, p_referencia, 'pendiente')
  returning id into v_pedido_id;

  for v_linea in select * from jsonb_array_elements(p_lineas) loop
    v_cantidad := (v_linea->>'cantidad')::int;

    select * into v_producto from public.productos
     where id = (v_linea->>'producto_id')::bigint
     for update;
    if not found then
      raise exception 'Producto no encontrado';
    end if;

    if v_linea->>'variante' = '' then
      v_stock := v_producto.stock;
    else
      select (v->>'stock')::int into v_stock
        from jsonb_array_elements(v_producto.variantes) as t(v)
       where v->>'nombre' = v_linea->>'variante';
    end if;

    select coalesce(sum(i.cantidad), 0) into v_reservado
      from public.pedido_items i
      join public.pedidos p on p.id = i.pedido_id
     where i.producto_id = v_producto.id
       and i.variante = v_linea->>'variante'
       and p.estado = 'pendiente'
       and p.creado_en > now() - interval '30 minutes';

    if v_stock is not null and v_reservado + v_cantidad > v_stock then
      raise exception 'Sin stock suficiente';
    end if;

    insert into public.pedido_items (pedido_id, producto_id, nombre, variante, cantidad, precio_unitario)
    values (
      v_pedido_id,
      v_producto.id,
      v_linea->>'nombre',
      v_linea->>'variante',
      v_cantidad,
      (v_linea->>'precio_unitario')::numeric
    );
  end loop;

  return v_pedido_id;
end;
$$;

-- Marca un pedido con el estado de Wompi. Si pasa a 'pagado' por primera vez, descuenta el inventario.
-- Es idempotente: Wompi puede reenviar el mismo evento sin descontar dos veces.
create or replace function public.registrar_pago(p_pedido_id bigint, p_estado text, p_transaccion_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_estado_previo text;
  v_linea record;
begin
  select estado into v_estado_previo from public.pedidos where id = p_pedido_id for update;

  update public.pedidos
     set estado = p_estado, transaccion_id = p_transaccion_id
   where id = p_pedido_id;

  if p_estado <> 'pagado' or v_estado_previo = 'pagado' then
    return;
  end if;

  for v_linea in
    select producto_id, variante, sum(cantidad) as cantidad
      from public.pedido_items
     where pedido_id = p_pedido_id and producto_id is not null
     group by producto_id, variante
  loop
    if v_linea.variante = '' then
      update public.productos
         set stock = greatest(stock - v_linea.cantidad, 0)
       where id = v_linea.producto_id and stock is not null;
    else
      update public.productos p
         set variantes = (
           select coalesce(
             jsonb_agg(
               case
                 when t.v->>'nombre' = v_linea.variante and t.v->>'stock' is not null
                   then jsonb_set(t.v, '{stock}', to_jsonb(greatest((t.v->>'stock')::int - v_linea.cantidad, 0)))
                 else t.v
               end
               order by t.n
             ),
             '[]'::jsonb
           )
             from jsonb_array_elements(p.variantes) with ordinality as t(v, n)
         )
       where p.id = v_linea.producto_id;
    end if;
  end loop;
end;
$$;

revoke execute on function public.crear_pedido(text, text, numeric, jsonb) from public, anon, authenticated;
revoke execute on function public.registrar_pago(bigint, text, text) from public, anon, authenticated;
