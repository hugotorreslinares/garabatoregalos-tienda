# Plan de mejora

Objetivo: producto de tienda en línea listo para vender a pequeños negocios en Bogotá, con mensualidad por mantenimiento y optimización.

Estados: `Hecho`, `En curso`, `Pendiente`.

| #   | Punto                                                                                          | Estado    | Notas                                                                                           |
| --- | ---------------------------------------------------------------------------------------------- | --------- | ----------------------------------------------------------------------------------------------- |
| 1   | Infraestructura multi-tienda (`tienda_id`, RLS por tienda, una instancia para varios clientes) | Pendiente | Define el modelo de negocio. Cambio grande.                                                     |
| 2   | Conciliación de pagos en el panel del dueño                                                    | Pendiente | Wompi ya cubre PSE, Nequi y tarjeta.                                                            |
| 3   | Facturación electrónica DIAN (proveedor tecnológico)                                           | Pendiente | Obligatoria para negocios formales.                                                             |
| 4   | Envíos en Bogotá (costo fijo o por zona, recogida, guía)                                       | Pendiente | Mínimo: costo fijo y recogida.                                                                  |
| 5   | Inventario numérico con descuento al pagar y reserva de 30 min                                 | Hecho     | Requiere `migracion-inventario.sql`. Sin prueba contra Supabase real.                           |
| 6   | Variantes (talla, color, tamaño) con inventario por variante                                   | Hecho     | Requiere `migracion-variantes.sql`. Favoritos por variante: `migracion-favoritos-variante.sql`. |
| 7   | Botón de WhatsApp en producto y pie                                                            | Hecho     | Canal principal de venta en Colombia.                                                           |
| 8   | Páginas legales editables (términos, privacidad)                                               | Hecho     | Ley 1581 de 2012. Cookies: pendiente de texto propio.                                           |
| 9   | Alta de tienda sin código para el cliente                                                      | Pendiente | Depende del punto 1.                                                                            |
| 10  | Métricas en el panel y respaldo de la base                                                     | Hecho     | Requiere `migracion-metricas.sql`. Respaldo: `npm run respaldo`.                                |

## Orden de trabajo

1. Sesión de hoy: 10, 8, 7, 6, 5 (hechos, falta probar en Supabase real).
2. Siguiente sesión: 1, 2, 3, 4, 9.

## Notas técnicas

- Los cambios de base de datos van en `supabase/migracion-<tema>.sql` y el dueño los ejecuta en el SQL Editor.
- Cada punto debe pasar `npm run build` antes de commit.
