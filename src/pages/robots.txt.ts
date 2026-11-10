import type { APIRoute } from 'astro';
import { CACHE_PUBLICA } from '../lib/cache';

// Las páginas privadas (carrito, cuenta, login, admin) llevan <meta name="robots" content="noindex">.
// No se bloquean aquí para que los buscadores puedan leer esa meta.
export const GET: APIRoute = ({ site, url }) => {
  const base = site ?? url;
  const cuerpo = `User-agent: *\nAllow: /\n\nSitemap: ${new URL('/sitemap.xml', base).toString()}\n`;

  return new Response(cuerpo, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': CACHE_PUBLICA },
  });
};
