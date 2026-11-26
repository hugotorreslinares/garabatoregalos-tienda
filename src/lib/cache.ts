// Páginas públicas: el navegador y el CDN de Vercel revalidan en cada visita.
// Sin esto el CDN guarda el HTML con la configuración anterior (tema, textos, portada) y tarda en mostrar los cambios del admin.
export const CACHE_PUBLICA = 'public, max-age=0, must-revalidate';
