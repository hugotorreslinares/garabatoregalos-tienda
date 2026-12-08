-- Fase 1 multi-tienda: tablas, membresías y columnas tienda_id.
-- Aditiva y compatible con la versión actual: los datos existentes quedan en la tienda 'principal'
-- y un trigger asigna tienda_id a las filas que inserte el código anterior.
-- Ejecutar en el SQL Editor de Supabase después de migracion-categorias.sql y migracion-pedidos-invitados.sql.

-- 1) Tiendas.
create table tiendas (
  id bigint generated always as identity primary key,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  nombre text not null check (length(trim(nombre)) between 1 and 80),
  creado_en timestamptz not null default now()
);

alter table tiendas enable row level security;

create policy "Tiendas visibles para todos"
  on tiendas for select
  to anon, authenticated
  using (true);

create policy "Admin de plataforma gestiona tiendas"
  on tiendas for all
  to authenticated
  using ((auth.jwt() ->> 'rol') = 'admin')
  with check ((auth.jwt() ->> 'rol') = 'admin');

-- 2) Membresías: qué usuario administra qué tienda. Solo el administrador de plataforma las asigna.
create table miembros_tienda (
  tienda_id bigint not null references tiendas (id) on delete cascade,
  user_id text not null,
  rol text not null default 'admin' check (rol in ('admin')),
  creado_en timestamptz not null default now(),
  primary key (tienda_id, user_id)
);

alter table miembros_tienda enable row level security;

create policy "Ver mis membresías"
  on miembros_tienda for select
  to authenticated
  using (user_id = auth.jwt() ->> 'sub');

create policy "Admin de plataforma gestiona membresías"
  on miembros_tienda for all
  to authenticated
  using ((auth.jwt() ->> 'rol') = 'admin')
  with check ((auth.jwt() ->> 'rol') = 'admin');

-- 3) Función de permiso: administrador de plataforma o miembro admin de esa tienda.
create or replace function public.es_admin_de(p_tienda bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (auth.jwt() ->> 'rol') = 'admin'
    or exists (
      select 1
      from public.miembros_tienda m
      where m.tienda_id = p_tienda
        and m.user_id = auth.jwt() ->> 'sub'
    );
$$;

revoke execute on function public.es_admin_de(bigint) from public, anon;
grant execute on function public.es_admin_de(bigint) to authenticated;

-- 4) Tienda principal con los datos actuales.
insert into tiendas (slug, nombre)
select 'principal', coalesce(nullif(trim(valor ->> 'nombre'), ''), 'Tienda principal')
from configuracion
where clave = 'negocio'
on conflict (slug) do nothing;

-- Si no existe la fila 'negocio', crear la tienda igualmente.
insert into tiendas (slug, nombre)
values ('principal', 'Tienda principal')
on conflict (slug) do nothing;

-- 5) Columnas tienda_id (nullable al inicio para no romper el código actual).
alter table productos add column tienda_id bigint references tiendas (id) on delete cascade;
alter table categorias add column tienda_id bigint references tiendas (id) on delete cascade;
alter table pedidos add column tienda_id bigint references tiendas (id) on delete set null;
alter table configuracion add column tienda_id bigint references tiendas (id) on delete cascade;

-- 6) Backfill: todo lo existente pasa a la tienda principal.
update productos set tienda_id = (select id from tiendas where slug = 'principal') where tienda_id is null;
update categorias set tienda_id = (select id from tiendas where slug = 'principal') where tienda_id is null;
update pedidos set tienda_id = (select id from tiendas where slug = 'principal') where tienda_id is null;
update configuracion set tienda_id = (select id from tiendas where slug = 'principal') where tienda_id is null;

-- 7) Trigger: si una inserción no trae tienda_id, usa la principal (compatibilidad con el código actual).
create or replace function public.asignar_tienda_por_defecto()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.tienda_id is null then
    select id into new.tienda_id from public.tiendas where slug = 'principal';
  end if;
  return new;
end;
$$;

create trigger productos_tienda_por_defecto before insert on productos
  for each row execute function public.asignar_tienda_por_defecto();
create trigger categorias_tienda_por_defecto before insert on categorias
  for each row execute function public.asignar_tienda_por_defecto();
create trigger pedidos_tienda_por_defecto before insert on pedidos
  for each row execute function public.asignar_tienda_por_defecto();
create trigger configuracion_tienda_por_defecto before insert on configuracion
  for each row execute function public.asignar_tienda_por_defecto();

-- 8) Políticas de productos: el administrador de la tienda de la fila (o de plataforma) decide.
drop policy "Admin crea productos" on productos;
drop policy "Admin edita productos" on productos;
drop policy "Admin elimina productos" on productos;

create policy "Admin de tienda crea productos"
  on productos for insert
  to authenticated
  with check (public.es_admin_de(tienda_id));

create policy "Admin de tienda edita productos"
  on productos for update
  to authenticated
  using (public.es_admin_de(tienda_id))
  with check (public.es_admin_de(tienda_id));

create policy "Admin de tienda elimina productos"
  on productos for delete
  to authenticated
  using (public.es_admin_de(tienda_id));

-- 9) Políticas de categorías.
drop policy "Admin gestiona categorías" on categorias;

create policy "Admin de tienda gestiona categorías"
  on categorias for all
  to authenticated
  using (public.es_admin_de(tienda_id))
  with check (public.es_admin_de(tienda_id));

-- Índices para consultas por tienda.
create index productos_tienda_idx on productos (tienda_id);
create index categorias_tienda_idx on categorias (tienda_id);
create index pedidos_tienda_idx on pedidos (tienda_id);
create index miembros_tienda_usuario_idx on miembros_tienda (user_id);
