// Reduce el tamaño de una imagen antes de subirla: lado mayor a maxLado y formato WebP.
// Los SVG se dejan tal cual porque son vectoriales.
export async function optimizarImagen(archivo: File, maxLado: number): Promise<Blob> {
  if (archivo.type === 'image/svg+xml') return archivo;

  const mapa = await createImageBitmap(archivo);
  try {
    const escala = Math.min(1, maxLado / Math.max(mapa.width, mapa.height));
    const lienzo = new OffscreenCanvas(Math.round(mapa.width * escala), Math.round(mapa.height * escala));
    const contexto = lienzo.getContext('2d');
    if (!contexto) throw new Error('El navegador no permite procesar imágenes.');

    contexto.drawImage(mapa, 0, 0, lienzo.width, lienzo.height);
    return await lienzo.convertToBlob({ type: 'image/webp', quality: 0.85 });
  } finally {
    mapa.close();
  }
}
