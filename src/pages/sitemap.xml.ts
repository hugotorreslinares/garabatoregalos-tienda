import type { APIRoute } from "astro";
import { CACHE_PUBLICA } from "../lib/cache";
import { obtenerCategorias } from "../lib/categorias";
import { obtenerProductos } from "../lib/productos";
import { escapar } from "../lib/requerir";

export const GET: APIRoute = async ({ site, url }) => {
  const base = site ?? url;
  const [productos, categorias] = await Promise.all([obtenerProductos(), obtenerCategorias()]);
  const rutas = [
    "/",
    "/preguntas-frecuentes",
    "/legal/terminos",
    "/legal/privacidad",
    ...categorias.map((categoria) => `/categoria/${categoria.slug}`),
    ...productos.map((producto) => `/producto/${producto.slug}`),
  ];

  const entradas = rutas
    .map((ruta) => `  <url><loc>${escapar(new URL(ruta, base).toString())}</loc></url>`)
    .join("\n");

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entradas}\n</urlset>\n`,
    {
      headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": CACHE_PUBLICA },
    },
  );
};
