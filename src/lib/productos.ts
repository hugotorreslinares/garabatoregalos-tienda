import { FILAS_PRUEBA } from './productos-prueba';
import { requerir } from './requerir';
import { supabase } from './supabase';

export const MAX_IMAGENES = 5;
export const MAX_FAQS = 20;

const BUCKET = 'productos';
const CLAVE_PRUEBA = 'productos-prueba';
const COLUMNAS =
  'id, nombre, precio, descripcion, slug, titulo_seo, descripcion_seo, sku, disponibilidad, imagenes, imagenes_alt, faqs(pregunta, respuesta, posicion)';
const EXTENSIONES: Readonly<Record<string, string>> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};
export const TIPOS_IMAGEN: readonly string[] = Object.keys(EXTENSIONES);
const MODO_PRUEBA = import.meta.env.PUBLIC_MODO_PRUEBA === 'true';

export const DISPONIBILIDADES = ['en_existencia', 'agotado'] as const;
export type Disponibilidad = (typeof DISPONIBILIDADES)[number];

export type Faq = { readonly pregunta: string; readonly respuesta: string };

type FilaFaq = Faq & { readonly posicion: number };

// Forma de la fila en la base de datos.
export type FilaProducto = {
  id: number;
  nombre: string;
  precio: number;
  descripcion: string;
  slug: string;
  titulo_seo: string;
  descripcion_seo: string;
  sku: string | null;
  disponibilidad: Disponibilidad;
  // Rutas en el bucket 'productos' (en modo prueba, data URLs).
  imagenes: string[];
  imagenes_alt: string[];
  faqs?: FilaFaq[];
};

export type Producto = {
  readonly id: number;
  readonly nombre: string;
  readonly precio: number;
  readonly descripcion: string;
  readonly slug: string;
  readonly tituloSeo: string;
  readonly descripcionSeo: string;
  readonly sku: string | null;
  readonly disponibilidad: Disponibilidad;
  readonly rutas: readonly string[];
  readonly imagenes: readonly string[];
  readonly imagenesAlt: readonly string[];
  readonly faqs: readonly Faq[];
};

export type DatosProducto = {
  readonly nombre: string;
  readonly precio: number;
  readonly descripcion: string;
  readonly slug: string;
  readonly tituloSeo: string;
  readonly descripcionSeo: string;
  readonly sku: string | null;
  readonly disponibilidad: Disponibilidad;
  readonly imagenesAlt: readonly string[];
  readonly faqs: readonly Faq[];
};

function urlImagen(ruta: string): string {
  if (ruta.startsWith('http') || ruta.startsWith('data:')) return ruta;
  return supabase.storage.from(BUCKET).getPublicUrl(ruta).data.publicUrl;
}

function aProducto(fila: FilaProducto): Producto {
  const faqs = [...(fila.faqs ?? [])]
    .sort((a, b) => a.posicion - b.posicion)
    .map(({ pregunta, respuesta }) => ({ pregunta, respuesta }));

  return {
    id: fila.id,
    nombre: fila.nombre,
    precio: fila.precio,
    descripcion: fila.descripcion,
    slug: fila.slug,
    tituloSeo: fila.titulo_seo,
    descripcionSeo: fila.descripcion_seo,
    sku: fila.sku,
    disponibilidad: fila.disponibilidad,
    rutas: fila.imagenes,
    imagenes: fila.imagenes.map(urlImagen),
    imagenesAlt: fila.imagenes_alt,
    faqs,
  };
}

function filaDesdeDatos(id: number, datos: DatosProducto, rutas: readonly string[]): FilaProducto {
  return {
    id,
    nombre: datos.nombre,
    precio: datos.precio,
    descripcion: datos.descripcion,
    slug: datos.slug,
    titulo_seo: datos.tituloSeo,
    descripcion_seo: datos.descripcionSeo,
    sku: datos.sku,
    disponibilidad: datos.disponibilidad,
    imagenes: [...rutas],
    imagenes_alt: [...datos.imagenesAlt],
    faqs: datos.faqs.map((faq, posicion) => ({ ...faq, posicion })),
  };
}

function columnasDesdeDatos(datos: DatosProducto, rutas: readonly string[]) {
  return {
    nombre: datos.nombre,
    precio: datos.precio,
    descripcion: datos.descripcion,
    slug: datos.slug,
    titulo_seo: datos.tituloSeo,
    descripcion_seo: datos.descripcionSeo,
    sku: datos.sku,
    disponibilidad: datos.disponibilidad,
    imagenes: [...rutas],
    imagenes_alt: [...datos.imagenesAlt],
  };
}

function filasPrueba(): FilaProducto[] {
  // En el servidor no hay localStorage: se usan los datos base.
  if (typeof localStorage === 'undefined') return [...FILAS_PRUEBA];

  const guardado = localStorage.getItem(CLAVE_PRUEBA);
  return guardado ? JSON.parse(guardado) : [...FILAS_PRUEBA];
}

function guardarFilasPrueba(filas: FilaProducto[]): void {
  localStorage.setItem(CLAVE_PRUEBA, JSON.stringify(filas));
}

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function validar(datos: DatosProducto, rutas: readonly string[]): void {
  if (!datos.nombre.trim()) throw new Error('El nombre es obligatorio.');
  if (!Number.isFinite(datos.precio) || datos.precio < 0) {
    throw new Error('El precio debe ser un número mayor o igual a 0.');
  }
  if (!datos.descripcion.trim()) throw new Error('La descripción es obligatoria.');
  if (!SLUG.test(datos.slug)) throw new Error('El enlace solo puede tener minúsculas, números y guiones.');
  if (datos.tituloSeo.length < 10 || datos.tituloSeo.length > 60) {
    throw new Error('El título SEO debe tener entre 10 y 60 caracteres.');
  }
  if (datos.descripcionSeo.length < 50 || datos.descripcionSeo.length > 160) {
    throw new Error('La descripción SEO debe tener entre 50 y 160 caracteres.');
  }
  if (!DISPONIBILIDADES.includes(datos.disponibilidad)) throw new Error('Disponibilidad no válida.');
  if (rutas.length === 0) throw new Error('Sube al menos una imagen.');
  if (rutas.length > MAX_IMAGENES) throw new Error(`Máximo ${MAX_IMAGENES} imágenes por producto.`);
  if (datos.imagenesAlt.length !== rutas.length || datos.imagenesAlt.some((alt) => !alt.trim())) {
    throw new Error('Cada imagen necesita un texto alternativo.');
  }
  if (datos.faqs.length > MAX_FAQS) throw new Error(`Máximo ${MAX_FAQS} preguntas frecuentes.`);
  if (datos.faqs.some((faq) => !faq.pregunta.trim() || !faq.respuesta.trim())) {
    throw new Error('Cada pregunta frecuente necesita pregunta y respuesta.');
  }
}

async function reemplazarFaqs(productoId: number, faqs: readonly Faq[]): Promise<void> {
  const { error: errorBorrado } = await supabase.from('faqs').delete().eq('producto_id', productoId);
  if (errorBorrado) throw new Error(`No se pudieron actualizar las preguntas: ${errorBorrado.message}`);

  if (faqs.length === 0) return;

  const { error } = await supabase.from('faqs').insert(
    faqs.map((faq, posicion) => ({
      producto_id: productoId,
      pregunta: faq.pregunta,
      respuesta: faq.respuesta,
      posicion,
    })),
  );
  if (error) throw new Error(`No se pudieron guardar las preguntas: ${error.message}`);
}

export async function obtenerProductos(): Promise<Producto[]> {
  if (MODO_PRUEBA) return filasPrueba().sort((a, b) => a.id - b.id).map(aProducto);

  const { data, error } = await supabase
    .from('productos')
    .select(COLUMNAS)
    .order('id')
    .returns<FilaProducto[]>();

  if (error) throw new Error(`No se pudieron cargar los productos: ${error.message}`);
  return data.map(aProducto);
}

export async function obtenerProductosPorIds(ids: readonly number[]): Promise<Producto[]> {
  if (MODO_PRUEBA) return filasPrueba().filter((fila) => ids.includes(fila.id)).map(aProducto);

  const { data, error } = await supabase
    .from('productos')
    .select(COLUMNAS)
    .in('id', ids)
    .returns<FilaProducto[]>();

  if (error) throw new Error(`No se pudieron cargar los productos: ${error.message}`);
  return data.map(aProducto);
}

export async function obtenerProductoPorSlug(slug: string): Promise<Producto | null> {
  if (MODO_PRUEBA) {
    const fila = filasPrueba().find((item) => item.slug === slug);
    return fila ? aProducto(fila) : null;
  }

  const { data, error } = await supabase
    .from('productos')
    .select(COLUMNAS)
    .eq('slug', slug)
    .returns<FilaProducto[]>();

  if (error) throw new Error(`No se pudo cargar el producto: ${error.message}`);
  return data[0] ? aProducto(data[0]) : null;
}

function leerComoDataUrl(archivo: File): Promise<string> {
  return new Promise((resolver, rechazar) => {
    const lector = new FileReader();
    lector.onload = () => resolver(String(lector.result));
    lector.onerror = () => rechazar(lector.error);
    lector.readAsDataURL(archivo);
  });
}

// Devuelve la ruta (o data URL en modo prueba) que se guarda en el producto.
export async function subirImagen(archivo: File): Promise<string> {
  const extension = EXTENSIONES[archivo.type];
  if (!extension) throw new Error(`Formato no permitido: ${archivo.type}`);
  if (MODO_PRUEBA) return leerComoDataUrl(archivo);

  const ruta = `${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(ruta, archivo, { contentType: archivo.type });

  if (error) throw new Error(`No se pudo subir la imagen: ${error.message}`);
  return ruta;
}

export async function eliminarImagenes(rutas: readonly string[]): Promise<void> {
  // En modo prueba las imágenes viven dentro del producto; no hay storage que limpiar.
  if (MODO_PRUEBA || rutas.length === 0) return;

  const { error } = await supabase.storage.from(BUCKET).remove([...rutas]);
  if (error) throw new Error(`No se pudieron eliminar las imágenes: ${error.message}`);
}

export async function crearProducto(datos: DatosProducto, rutas: readonly string[]): Promise<void> {
  validar(datos, rutas);

  if (MODO_PRUEBA) {
    const filas = filasPrueba();
    const id = Math.max(0, ...filas.map((fila) => fila.id)) + 1;
    guardarFilasPrueba([...filas, filaDesdeDatos(id, datos, rutas)]);
    return;
  }

  const { data, error } = await supabase
    .from('productos')
    .insert(columnasDesdeDatos(datos, rutas))
    .select('id')
    .returns<{ id: number }[]>();

  if (error) throw new Error(`No se pudo crear el producto: ${error.message}`);
  await reemplazarFaqs(requerir(data[0], 'producto creado').id, datos.faqs);
}

export async function actualizarProducto(
  id: number,
  datos: DatosProducto,
  rutas: readonly string[],
): Promise<void> {
  validar(datos, rutas);

  if (MODO_PRUEBA) {
    guardarFilasPrueba(
      filasPrueba().map((fila) => (fila.id === id ? filaDesdeDatos(id, datos, rutas) : fila)),
    );
    return;
  }

  const { data, error } = await supabase
    .from('productos')
    .update(columnasDesdeDatos(datos, rutas))
    .eq('id', id)
    .select('id')
    .returns<{ id: number }[]>();

  if (error) throw new Error(`No se pudo actualizar el producto: ${error.message}`);
  if (data.length === 0) throw new Error(`No se actualizó el producto ${id}: sin permiso o no existe.`);

  await reemplazarFaqs(id, datos.faqs);
}

export async function eliminarProducto(producto: Producto): Promise<void> {
  if (MODO_PRUEBA) {
    guardarFilasPrueba(filasPrueba().filter((fila) => fila.id !== producto.id));
    return;
  }

  const { data, error } = await supabase
    .from('productos')
    .delete()
    .eq('id', producto.id)
    .select('id')
    .returns<{ id: number }[]>();

  if (error) throw new Error(`No se pudo eliminar el producto: ${error.message}`);
  if (data.length === 0) throw new Error(`No se eliminó el producto ${producto.id}: sin permiso o no existe.`);

  await eliminarImagenes(producto.rutas);
}
