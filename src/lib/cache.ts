// Páginas públicas: el CDN de Vercel las guarda 60 s y sirve la copia vencida mientras regenera.
// Los cambios del admin aparecen en un minuto como máximo.
export const CACHE_PUBLICA = 'public, s-maxage=60, stale-while-revalidate=3600';
