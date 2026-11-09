import { FILAS_PRUEBA } from './productos-prueba';
import { supabase } from './supabase';

export const MAX_IMAGENES = 5;

const BUCKET = 'productos';
const CLAVE_PRUEBA = 'productos-prueba';
const COLUMNAS = 'id, nombre, precio, descripcion, imagenes';
const EXTENSIONES: Readonly<Record<string, string>> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};
export const TIPOS_IMAGEN: readonly string[] = Object.keys(EXTENSIONES);
const MODO_PRUEBA = import.meta.env.PUBLIC_MODO_PRUEBA === 'true';

export type FilaProducto = {
  id: number;
  nombre: string;
  precio: number;
  descripcion: string;
  // Rutas en el bucket 'productos' (en modo prueba, data URLs).
  imagenes: string[];
};

export type Producto = {
  readonly id: number;
  readonly nombre: string;
  readonly precio: number;
  readonly descripcion: string;
  readonly rutas: readonly string[];
  readonly imagenes: readonly string[];
};

export type DatosProducto = {
  readonly nombre: string;
  readonly precio: number;
  readonly descripcion: string;
};

function urlImagen(ruta: string): string {
  if (ruta.startsWith('http') || ruta.startsWith('data:')) return ruta;
  return supabase.storage.from(BUCKET).getPublicUrl(ruta).data.publicUrl;
}

function aProducto(fila: FilaProducto): Producto {
  return {
    id: fila.id,
    nombre: fila.nombre,
    precio: fila.precio,
    descripcion: fila.descripcion,
    rutas: fila.imagenes,
    imagenes: fila.imagenes.map(urlImagen),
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

function validar(datos: DatosProducto, rutas: readonly string[]): void {
  if (!datos.nombre.trim()) throw new Error('El nombre es obligatorio.');
  if (!Number.isFinite(datos.precio) || datos.precio < 0) {
    throw new Error('El precio debe ser un número mayor o igual a 0.');
  }
  if (!datos.descripcion.trim()) throw new Error('La descripción es obligatoria.');
  if (rutas.length > MAX_IMAGENES) throw new Error(`Máximo ${MAX_IMAGENES} imágenes por producto.`);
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
    guardarFilasPrueba([...filas, { id, ...datos, imagenes: [...rutas] }]);
    return;
  }

  const { error } = await supabase.from('productos').insert({ ...datos, imagenes: [...rutas] });
  if (error) throw new Error(`No se pudo crear el producto: ${error.message}`);
}

export async function actualizarProducto(
  id: number,
  datos: DatosProducto,
  rutas: readonly string[],
): Promise<void> {
  validar(datos, rutas);

  if (MODO_PRUEBA) {
    guardarFilasPrueba(
      filasPrueba().map((fila) => (fila.id === id ? { id, ...datos, imagenes: [...rutas] } : fila)),
    );
    return;
  }

  const { data, error } = await supabase
    .from('productos')
    .update({ ...datos, imagenes: [...rutas] })
    .eq('id', id)
    .select('id')
    .returns<{ id: number }[]>();

  if (error) throw new Error(`No se pudo actualizar el producto: ${error.message}`);
  if (data.length === 0) throw new Error(`No se actualizó el producto ${id}: sin permiso o no existe.`);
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
