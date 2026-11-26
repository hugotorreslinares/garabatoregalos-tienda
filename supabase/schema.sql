-- Ejecutar completo en el SQL Editor de Supabase (instalación nueva).
-- Si la base ya existe, usar supabase/migracion-seo.sql.

create table productos (
  id bigint generated always as identity primary key,
  nombre text not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  precio numeric(10, 2) not null check (precio >= 0),
  descripcion text not null,
  titulo_seo text not null,
  descripcion_seo text not null,
  sku text unique,
  disponibilidad text not null default 'en_existencia' check (disponibilidad in ('en_existencia', 'agotado')),
  -- Rutas dentro del bucket 'productos'. Máximo 5 imágenes por producto.
  imagenes text[] not null default '{}' check (cardinality(imagenes) <= 5),
  -- Texto alternativo de cada imagen, en el mismo orden que 'imagenes'.
  imagenes_alt text[] not null default '{}' check (cardinality(imagenes_alt) = cardinality(imagenes))
);

alter table productos enable row level security;

create policy "Productos visibles para todos"
  on productos for select
  to anon, authenticated
  using (true);

-- Administradores: el claim 'rol' = 'admin' viene de app_metadata vía hook de acceso (ver supabase/migracion-auth.sql).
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

insert into productos (nombre, slug, precio, descripcion, titulo_seo, descripcion_seo, imagenes, imagenes_alt) values
  ('Lámpara Arco', 'lampara-arco', 2400,
    'Lámpara de mesa de acero negro mate. Base de mármol. Altura 60 cm.',
    'Lámpara Arco de mesa en acero negro',
    'Lámpara de mesa de acero negro mate con base de mármol y 60 cm de altura. Diseño minimalista para sala o estudio.',
    array['https://placehold.co/800x1000/ffffff/000000?text=Lampara+1', 'https://placehold.co/800x1000/ffffff/000000?text=Lampara+2'],
    array['Lámpara Arco de acero negro mate', 'Base de mármol de la lámpara Arco']),
  ('Silla Bloque', 'silla-bloque', 5800,
    'Silla de madera de nogal. Asiento sólido. Acabado mate.',
    'Silla Bloque de nogal con asiento sólido',
    'Silla de madera de nogal con asiento sólido y acabado mate. Diseño minimalista para comedor o estudio.',
    array['https://placehold.co/800x1000/ffffff/000000?text=Silla+1', 'https://placehold.co/800x1000/ffffff/000000?text=Silla+2'],
    array['Silla Bloque de nogal vista frontal', 'Silla Bloque de nogal vista lateral']),
  ('Vaso Cónico', 'vaso-conico', 650,
    'Vaso de vidrio soplado. Capacidad 350 ml.',
    'Vaso cónico de vidrio soplado 350 ml',
    'Vaso cónico de vidrio soplado con capacidad de 350 ml. Pieza sencilla para bebidas frías o calientes.',
    array['https://placehold.co/800x1000/ffffff/000000?text=Vaso+1', 'https://placehold.co/800x1000/ffffff/000000?text=Vaso+2'],
    array['Vaso cónico de vidrio soplado', 'Vaso cónico con capacidad de 350 ml']);

-- Preguntas frecuentes globales del sitio. Se muestran en /preguntas-frecuentes con FAQPage.
create table faqs (
  id bigint generated always as identity primary key,
  pregunta text not null,
  respuesta text not null,
  posicion int not null default 0
);

alter table faqs enable row level security;

create policy "FAQs visibles para todos"
  on faqs for select
  to anon, authenticated
  using (true);

create policy "Admin gestiona FAQs"
  on faqs for all
  to authenticated
  using ((auth.jwt() ->> 'rol') = 'admin')
  with check ((auth.jwt() ->> 'rol') = 'admin');

-- Reseñas: desactivadas por defecto en la configuración (ver tabla configuracion).
create table resenas (
  id bigint generated always as identity primary key,
  producto_id bigint not null references productos (id) on delete cascade,
  autor text not null,
  calificacion int not null check (calificacion between 1 and 5),
  comentario text not null,
  creado_en timestamptz not null default now()
);

alter table resenas enable row level security;

create policy "Reseñas visibles para todos"
  on resenas for select
  to anon, authenticated
  using (true);

create policy "Admin gestiona reseñas"
  on resenas for all
  to authenticated
  using ((auth.jwt() ->> 'rol') = 'admin')
  with check ((auth.jwt() ->> 'rol') = 'admin');

-- Configuración del sitio editable desde /admin. Clave-valor en jsonb.
create table configuracion (
  clave text primary key,
  valor jsonb not null
);

alter table configuracion enable row level security;

create policy "Configuración visible para todos"
  on configuracion for select
  to anon, authenticated
  using (true);

create policy "Admin edita configuración"
  on configuracion for all
  to authenticated
  using ((auth.jwt() ->> 'rol') = 'admin')
  with check ((auth.jwt() ->> 'rol') = 'admin');

insert into configuracion (clave, valor) values
  ('moneda', '"COP"'),
  ('locale', '"es-CO"'),
  ('resenas_activas', 'false'),
  ('negocio', '{"nombre": "Mi tienda", "ciudad": "", "correo": "", "telefono": "", "redes": []}');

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

-- Favoritos: user_id es el id de Supabase Auth (claim sub del token).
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
  referencia text unique,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'pagado', 'rechazado', 'error')),
  transaccion_id text,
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
-- Logo del sitio y configuración visual. Ejecutar en el SQL Editor de Supabase.
-- Las instalaciones nuevas ya incluyen esto en schema.sql.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sitio', 'sitio', true, 2097152, array['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'])
on conflict (id) do nothing;

create policy "Archivos del sitio visibles para todos"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'sitio');

create policy "Admin sube archivos del sitio"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'sitio' and (auth.jwt() ->> 'rol') = 'admin');

create policy "Admin reemplaza archivos del sitio"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'sitio' and (auth.jwt() ->> 'rol') = 'admin');

create policy "Admin elimina archivos del sitio"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'sitio' and (auth.jwt() ->> 'rol') = 'admin');
