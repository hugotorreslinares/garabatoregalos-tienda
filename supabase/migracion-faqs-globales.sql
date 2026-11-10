-- Las preguntas frecuentes pasan a ser globales del sitio (no por producto).
-- Ejecutar en el SQL Editor de Supabase si ya existe la tabla faqs con producto_id.

alter table faqs drop column producto_id;
