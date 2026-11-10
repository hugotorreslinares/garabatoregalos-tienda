-- Solo para bases ya creadas con la versión previa de schema.sql (antes de SEO, FAQ, reseñas y configuración).
-- Después de ejecutarlo, editar cada producto en /admin para poner su slug, título y descripción SEO y textos alternativos.

alter table productos
  add column slug text,
  add column titulo_seo text,
  add column descripcion_seo text,
  add column sku text,
  add column disponibilidad text not null default 'en_existencia' check (disponibilidad in ('en_existencia', 'agotado')),
  add column imagenes_alt text[] not null default '{}';

update productos set
  slug = 'producto-' || id,
  titulo_seo = nombre,
  descripcion_seo = descripcion,
  imagenes_alt = array(select '' from generate_series(1, cardinality(imagenes)));

alter table productos
  alter column slug set not null,
  alter column titulo_seo set not null,
  alter column descripcion_seo set not null,
  add constraint productos_slug_formato check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  add constraint productos_slug_unico unique (slug),
  add constraint productos_sku_unico unique (sku),
  add constraint productos_alt_coincide check (cardinality(imagenes_alt) = cardinality(imagenes));

create table faqs (
  id bigint generated always as identity primary key,
  producto_id bigint not null references productos (id) on delete cascade,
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
  ('negocio', '{"nombre": "Garabato Regalos", "ciudad": "", "correo": "", "telefono": "", "redes": []}');
