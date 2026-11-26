-- Compra sin cuenta: pedidos con datos del cliente en lugar de usuario. Ejecutar en el SQL Editor de Supabase.
-- Después de migracion-inventario.sql (reemplaza la función crear_pedido).

alter table pedidos alter column user_id drop not null;
alter table pedidos
  add column cliente_nombre text,
  add column cliente_correo text,
  add column cliente_telefono text,
  add column cliente_direccion text;
alter table pedidos add constraint pedidos_comprador_check
  check (user_id is not null or cliente_correo is not null);

drop function if exists public.crear_pedido(text, text, numeric, jsonb);

-- Igual que antes, pero acepta un comprador sin cuenta (p_cliente) cuando no hay usuario.
create or replace function public.crear_pedido(
  p_user_id text,
  p_referencia text,
  p_total numeric,
  p_lineas jsonb,
  p_cliente jsonb default null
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
  insert into public.pedidos (
    user_id, total, referencia, estado,
    cliente_nombre, cliente_correo, cliente_telefono, cliente_direccion
  )
  values (
    p_user_id, p_total, p_referencia, 'pendiente',
    p_cliente->>'nombre', p_cliente->>'correo', p_cliente->>'telefono', p_cliente->>'direccion'
  )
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

revoke execute on function public.crear_pedido(text, text, numeric, jsonb, jsonb) from public, anon, authenticated;
