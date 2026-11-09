-- Solo para bases ya creadas con la versión anterior de schema.sql.
-- Para instalaciones nuevas, schema.sql ya incluye todo esto.

alter table productos
  add constraint productos_max_imagenes check (cardinality(imagenes) <= 5);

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
