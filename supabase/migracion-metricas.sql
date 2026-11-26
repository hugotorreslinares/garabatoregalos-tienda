-- Permite al administrador leer todos los pedidos para el resumen de /admin.
-- Ejecutar en el SQL Editor de Supabase (después de schema.sql y migracion-pagos.sql).

create policy "Admin ve todos los pedidos"
  on pedidos for select
  to authenticated
  using ((auth.jwt() ->> 'rol') = 'admin');
