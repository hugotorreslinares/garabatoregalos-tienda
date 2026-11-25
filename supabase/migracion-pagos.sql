-- Pagos Wompi: referencia, estado y transacción en pedidos.
-- Ejecutar una sola vez en bases creadas con la versión previa de schema.sql.

alter table pedidos
  add column if not exists referencia text unique,
  add column if not exists estado text not null default 'pendiente'
    check (estado in ('pendiente', 'pagado', 'rechazado', 'error')),
  add column if not exists transaccion_id text;
