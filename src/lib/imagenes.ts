// Reduce el tamaño de una imagen antes de subirla: lado mayor a maxLado y formato WebP.
// Los SVG se dejan tal cual porque son vectoriales.
export async function optimizarImagen(archivo: File, maxLado: number): Promise<Blob> {
  if (archivo.type === "image/svg+xml") return archivo;

  const mapa = await createImageBitmap(archivo);
  try {
    const escala = Math.min(1, maxLado / Math.max(mapa.width, mapa.height));
    const lienzo = new OffscreenCanvas(
      Math.round(mapa.width * escala),
      Math.round(mapa.height * escala),
    );
    const contexto = lienzo.getContext("2d");
    if (!contexto) throw new Error("El navegador no permite procesar imágenes.");

    contexto.drawImage(mapa, 0, 0, lienzo.width, lienzo.height);
    return await lienzo.convertToBlob({ type: "image/webp", quality: 0.85 });
  } finally {
    mapa.close();
  }
}

// Las imágenes nuevas se guardan en dos tamaños: "<id>-1600.<ext>" (ficha) y "<id>-800.<ext>" (tarjetas).
// Las imágenes anteriores no tienen variante y se sirven tal cual.
const MARCA_ORIGINAL = /-1600\.(jpg|png|webp)$/;

export function rutaMiniatura(ruta: string): string | null {
  return MARCA_ORIGINAL.test(ruta) ? ruta.replace(MARCA_ORIGINAL, "-800.$1") : null;
}

export function srcsetImagen(url: string): string | undefined {
  const miniatura = rutaMiniatura(url);
  return miniatura ? `${miniatura} 800w, ${url} 1600w` : undefined;
}
