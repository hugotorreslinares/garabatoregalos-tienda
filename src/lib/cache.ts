// Páginas públicas: el CDN de Vercel guarda el HTML 30 s y lo revalida en segundo plano hasta 30 s más.
// Un cambio del admin tarda como mucho ~1 min en verse para visitantes que ya tienen la página en caché.
export const CACHE_PUBLICA = 'public, s-maxage=30, stale-while-revalidate=30';
