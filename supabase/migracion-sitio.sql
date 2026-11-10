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
