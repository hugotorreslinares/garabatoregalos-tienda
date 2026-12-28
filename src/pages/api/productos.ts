import type { APIRoute } from "astro";
import { CACHE_PUBLICA } from "../../lib/cache";
import { obtenerProductosPorIds } from "../../lib/productos";

const MAXIMO_IDS = 50;

// Datos públicos de productos para el carrito. Se cachean en el CDN; el pago revalida el stock en el servidor.
export const GET: APIRoute = async ({ url }) => {
  const ids = [
    ...new Set((url.searchParams.get("ids") ?? "").split(",").filter(Boolean).map(Number)),
  ];
  if (
    ids.length === 0 ||
    ids.length > MAXIMO_IDS ||
    ids.some((id) => !Number.isInteger(id) || id <= 0)
  ) {
    return Response.json({ error: "Parámetro ids inválido." }, { status: 400 });
  }

  const productos = await obtenerProductosPorIds(ids);
  const publicos = productos.map(
    ({ id, slug, nombre, precio, stock, variantes, imagenes, imagenesAlt }) => ({
      id,
      slug,
      nombre,
      precio,
      stock,
      variantes,
      imagenes,
      imagenesAlt,
    }),
  );
  return Response.json(publicos, { headers: { "Cache-Control": CACHE_PUBLICA } });
};
