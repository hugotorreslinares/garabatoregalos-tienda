# Análisis de rendimiento

Medido en producción (`tiendagarabatoregalos.vercel.app`) y en el build (`astro build`). No se ejecutó Lighthouse; las cifras son de transferencia, tiempos del navegador y tamaños de archivo.

## Mediciones

| Métrica | Valor | Nota |
| --- | --- | --- |
| JS de React compartido (`client.*.js`) | 66 KB gzip | Se carga en todas las páginas con islas |
| Supabase JS (`sesion.*.js`) | 55 KB gzip | Carrito, cuenta, login, recuperación y admin |
| Panel admin (`AdminPanel.*.js`) | 9 KB gzip | Solo `/admin` |
| Fuentes de Google | ~38 KB | Tema activo y hero |
| TTFB en portada (`curl`, sin caché de CDN) | ~510 ms | `x-vercel-cache: MISS` |
| TTFB en portada (navegador) | 82 ms | Probablemente con caché |
| First Contentful Paint (portada) | 440 ms | |
| Imagen hero (WebP) | 96 KB, 1024 px | |

## Hallazgos y mejoras, por impacto

1. **Caché de páginas públicas (alto impacto).** `CACHE_PUBLICA` es `public, max-age=0, must-revalidate`, así que el CDN de Vercel no guarda ninguna página. Cada visita ejecuta el servidor y varias consultas a Supabase (configuración en el middleware, categorías, productos). Propuesta: `public, s-maxage=60, stale-while-revalidate=300` en páginas de catálogo, producto y categoría. Un cambio en el admin tarda como máximo 60 s en verse.

2. **Supabase JS en el carrito (alto impacto en cliente).** `CarritoPagina` importa `lib/sesion` de forma estática, y eso arrastra Supabase Auth (55 KB gzip). Dos cambios: cargar la sesión solo al pagar o al pulsar «guardar en favoritos» (import dinámico), y leer los productos del carrito mediante un endpoint de la API con caché de CDN, en lugar de Supabase desde el navegador.

3. **React en páginas sin islas (medio impacto).** La cabecera es una isla, así que páginas como legal, preguntas frecuentes o pedido cargan React (66 KB gzip) aunque no tengan nada interactivo. Opción: volver a una cabecera renderizada en Astro con un script mínimo para el contador y la sesión. Coste: se pierde la coherencia de un solo modelo de componentes.

4. **Imágenes de producto a un solo tamaño (medio impacto).** Las imágenes se guardan a 1600 px y se muestran en tarjetas de unos 400 px. Propuesta: generar una variante de 800 px en la subida y usar `srcset`/`sizes` en tarjetas y galería. Revisar también si el plan de Supabase permite transformaciones de imagen antes de usarlas.

5. **Consultas repetidas por petición (medio impacto).** El middleware carga la configuración en cada petición y cada página vuelve a consultar categorías. Con la caché de CDN (punto 1) el efecto se reduce a las peticiones que llegan al servidor. Alternativa: caché en memoria con TTL corto en `configuracion.ts`.

6. **Fuentes (bajo impacto).** Añadir `preconnect` a `fonts.googleapis.com` y `fonts.gstatic.com` en `Base.astro`. Hoy solo hay `preconnect` a Supabase.

7. **Catálogo sin paginación (bajo impacto hoy).** `CatalogoProductos` renderiza todos los productos de la categoría. Con cientos de productos conviene paginar o usar `content-visibility: auto` en las tarjetas.

## Qué no tocar

- El HTML de catálogo, producto y categoría se renderiza en servidor. Las islas usan `client:load` solo donde el contenido debe verse antes de hidratar.
- Las imágenes de carrusel y las primeras de catálogo ya usan `loading="eager"` y `fetchpriority="high"` en la primera.
