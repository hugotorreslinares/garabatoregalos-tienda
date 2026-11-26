-- 4 productos de demostración para ver cómo queda la tienda. Ejecutar una sola vez en el SQL Editor de Supabase.
-- Se pueden borrar desde /admin como cualquier producto. Las imágenes son placeholders de placehold.co.
insert into productos (nombre, precio, descripcion, slug, titulo_seo, descripcion_seo, sku, disponibilidad, stock, variantes, destacado, imagenes, imagenes_alt)
values
  (
    '[Demo] Camiseta estampada', 45000,
    'Camiseta de algodón suave con estampado a todo color. Ideal para el día a día. Producto de demostración: bórralo cuando termines de probar la tienda.',
    'demo-camiseta-estampada',
    'Camiseta estampada de algodón (demo)',
    'Camiseta de algodón suave con estampado a todo color, para uso diario. Producto de demostración de la tienda.',
    null, 'en_existencia', null, '[]'::jsonb, true,
    array['https://placehold.co/800x1000/png?text=Camiseta+demo'],
    array['Camiseta estampada de demostración']
  ),
  (
    '[Demo] Vestido de algodón', 89000,
    'Vestido fresco de algodón, con corte cómodo y largo a la rodilla. Producto de demostración.',
    'demo-vestido-algodon',
    'Vestido de algodón fresco (demo)',
    'Vestido de algodón fresco, corte cómodo y largo a la rodilla. Producto de demostración de la tienda.',
    null, 'en_existencia', null, '[]'::jsonb, true,
    array['https://placehold.co/800x1000/png?text=Vestido+demo'],
    array['Vestido de algodón de demostración']
  ),
  (
    '[Demo] Pantalón jean', 120000,
    'Pantalón jean de corte recto con tres tallas disponibles. Producto de demostración con variantes e inventario.',
    'demo-pantalon-jean',
    'Pantalón jean corte recto (demo)',
    'Pantalón jean de corte recto con varias tallas disponibles. Producto de demostración con variantes e inventario.',
    null, 'en_existencia', null,
    '[{"nombre":"S","stock":3},{"nombre":"M","stock":5},{"nombre":"L","stock":null}]'::jsonb, true,
    array['https://placehold.co/800x1000/png?text=Pantalon+demo'],
    array['Pantalón jean de demostración']
  ),
  (
    '[Demo] Bolso de mano', 75000,
    'Bolso de mano en tela resistente, con bolsillo interior. Producto de demostración con inventario limitado.',
    'demo-bolso-mano',
    'Bolso de mano en tela resistente (demo)',
    'Bolso de mano en tela resistente con bolsillo interior. Producto de demostración con inventario limitado.',
    null, 'en_existencia', 4, '[]'::jsonb, false,
    array['https://placehold.co/800x1000/png?text=Bolso+demo'],
    array['Bolso de mano de demostración']
  );
