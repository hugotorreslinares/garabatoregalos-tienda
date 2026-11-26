-- Variantes con inventario propio (talla, color, tamaño). Ejecutar en el SQL Editor de Supabase, primero de estas migraciones.
-- Formato: [{"nombre": "S", "stock": 3}]. stock null = esa variante no controla inventario.
-- Una lista vacía significa que el producto no tiene variantes.

alter table productos add column variantes jsonb not null default '[]'::jsonb
  check (jsonb_typeof(variantes) = 'array' and jsonb_array_length(variantes) <= 20);
