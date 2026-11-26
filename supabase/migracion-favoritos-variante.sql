-- Favoritos por variante: el mismo producto puede estar en favoritos en varias tallas.
-- Ejecutar después de migracion-inventario.sql.

alter table favoritos add column variante text not null default '';
alter table favoritos drop constraint favoritos_pkey;
alter table favoritos add primary key (user_id, producto_id, variante);
