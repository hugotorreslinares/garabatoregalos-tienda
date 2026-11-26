-- Categorías de productos. Ejecutar en el SQL Editor de Supabase.
-- Lectura pública; solo el administrador (rol 'admin' en el token) crea o borra categorías.

create table categorias (
  id bigint generated always as identity primary key,
  nombre text not null check (length(trim(nombre)) between 1 and 60),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  creado_en timestamptz not null default now()
);

alter table categorias enable row level security;

create policy "Categorías visibles para todos"
  on categorias for select
  to anon, authenticated
  using (true);

create policy "Admin gestiona categorías"
  on categorias for all
  to authenticated
  using ((auth.jwt() ->> 'rol') = 'admin')
  with check ((auth.jwt() ->> 'rol') = 'admin');

-- Al borrar una categoría, sus productos quedan sin categoría.
alter table productos add column categoria_id bigint references categorias (id) on delete set null;
