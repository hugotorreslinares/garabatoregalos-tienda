-- Productos destacados: aparecen en la portada y en el detalle de otros productos. Ejecutar en el SQL Editor de Supabase.
alter table productos add column destacado boolean not null default false;
