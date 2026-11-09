-- Ejecutar completo en el SQL Editor de Supabase.

create table productos (
  id bigint generated always as identity primary key,
  nombre text not null,
  precio numeric(10, 2) not null check (precio >= 0),
  descripcion text not null,
  -- Rutas dentro del bucket 'productos'. Máximo 5 imágenes por producto.
  imagenes text[] not null default '{}' check (cardinality(imagenes) <= 5)
);

alter table productos enable row level security;

create policy "Productos visibles para todos"
  on productos for select
  to anon, authenticated
  using (true);

-- Administradores: el claim 'rol' = 'admin' viene del token de Firebase (ver docs/CONFIGURACION.md).
create policy "Admin crea productos"
  on productos for insert
  to authenticated
  with check ((auth.jwt() ->> 'rol') = 'admin');

create policy "Admin edita productos"
  on productos for update
  to authenticated
  using ((auth.jwt() ->> 'rol') = 'admin')
  with check ((auth.jwt() ->> 'rol') = 'admin');

create policy "Admin elimina productos"
  on productos for delete
  to authenticated
  using ((auth.jwt() ->> 'rol') = 'admin');

insert into productos (nombre, precio, descripcion, imagenes) values
  ('Lámpara Arco', 2400, 'Lámpara de mesa de acero negro mate. Base de mármol. Altura 60 cm.',
    array['https://placehold.co/800x1000/ffffff/000000?text=Lampara+1', 'https://placehold.co/800x1000/ffffff/000000?text=Lampara+2']),
  ('Silla Bloque', 5800, 'Silla de madera de nogal. Asiento sólido. Acabado mate.',
    array['https://placehold.co/800x1000/ffffff/000000?text=Silla+1', 'https://placehold.co/800x1000/ffffff/000000?text=Silla+2']),
  ('Vaso Cónico', 650, 'Vaso de vidrio soplado. Capacidad 350 ml.',
    array['https://placehold.co/800x1000/ffffff/000000?text=Vaso+1', 'https://placehold.co/800x1000/ffffff/000000?text=Vaso+2']);

-- Bucket público de lectura para imágenes de producto. Solo admin escribe.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('productos', 'productos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Imágenes de productos visibles para todos"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'productos');

create policy "Admin sube imágenes de productos"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'productos' and (auth.jwt() ->> 'rol') = 'admin');

create policy "Admin reemplaza imágenes de productos"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'productos' and (auth.jwt() ->> 'rol') = 'admin');

create policy "Admin elimina imágenes de productos"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'productos' and (auth.jwt() ->> 'rol') = 'admin');

-- Favoritos: user_id es el uid de Firebase (claim 'sub' del token).
create table favoritos (
  user_id text not null,
  producto_id bigint not null references productos (id) on delete cascade,
  creado_en timestamptz not null default now(),
  primary key (user_id, producto_id)
);

-- Pedidos: solo se crean desde el backend (service role). Sin política de insert para clientes.
create table pedidos (
  id bigint generated always as identity primary key,
  user_id text not null,
  total numeric(10, 2) not null check (total >= 0),
  creado_en timestamptz not null default now()
);

create table pedido_items (
  id bigint generated always as identity primary key,
  pedido_id bigint not null references pedidos (id) on delete cascade,
  producto_id bigint references productos (id) on delete set null,
  nombre text not null,
  cantidad int not null check (cantidad > 0),
  precio_unitario numeric(10, 2) not null check (precio_unitario >= 0)
);

alter table favoritos enable row level security;
alter table pedidos enable row level security;
alter table pedido_items enable row level security;

create policy "Ver mis favoritos"
  on favoritos for select
  to authenticated
  using (user_id = auth.jwt() ->> 'sub');

create policy "Agregar mis favoritos"
  on favoritos for insert
  to authenticated
  with check (user_id = auth.jwt() ->> 'sub');

create policy "Quitar mis favoritos"
  on favoritos for delete
  to authenticated
  using (user_id = auth.jwt() ->> 'sub');

create policy "Ver mis pedidos"
  on pedidos for select
  to authenticated
  using (user_id = auth.jwt() ->> 'sub');

create policy "Ver items de mis pedidos"
  on pedido_items for select
  to authenticated
  using (
    exists (
      select 1 from pedidos p
      where p.id = pedido_items.pedido_id
        and p.user_id = auth.jwt() ->> 'sub'
    )
  );
