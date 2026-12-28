import { optimizarImagen, rutaMiniatura } from "./imagenes";
import { FILAS_PRUEBA } from "./productos-prueba";
import { requerir } from "./requerir";
import { supabase } from "./supabase";
import { obtenerIdTiendaPrincipal } from "./tiendas";

export const MAX_IMAGENES = 5;
const MAX_LADO_IMAGEN = 1600;
const MAX_LADO_MINIATURA = 800;

const BUCKET = "productos";
const CLAVE_PRUEBA = "productos-prueba";
const COLUMNAS =
  "id, nombre, precio, descripcion, slug, titulo_seo, descripcion_seo, sku, disponibilidad, stock, variantes, destacado, categoria_id, imagenes, imagenes_alt";
const EXTENSIONES: Readonly<Record<string, string>> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
export const TIPOS_IMAGEN: readonly string[] = Object.keys(EXTENSIONES);
const MODO_PRUEBA = import.meta.env.PUBLIC_MODO_PRUEBA === "true";

export const DISPONIBILIDADES = ["en_existencia", "agotado"] as const;
export type Disponibilidad = (typeof DISPONIBILIDADES)[number];

export type Variante = { readonly nombre: string; readonly stock: number | null };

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
  destacado?: boolean;
  categoria_id?: number | null;
  // null = no se controla inventario.
  stock?: number | null;
  variantes?: Variante[];
  // Rutas en el bucket 'productos' (en modo prueba, data URLs).
  imagenes: string[];
  imagenes_alt: string[];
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
  readonly destacado: boolean;
  readonly categoriaId: number | null;
  readonly stock: number | null;
  readonly variantes: readonly Variante[];
  readonly rutas: readonly string[];
  readonly imagenes: readonly string[];
  readonly imagenesAlt: readonly string[];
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
  readonly destacado: boolean;
  readonly categoriaId: number | null;
  readonly stock: number | null;
  readonly variantes: readonly Variante[];
  readonly imagenesAlt: readonly string[];
};

function urlImagen(ruta: string): string {
  if (ruta.startsWith("http") || ruta.startsWith("data:")) return ruta;
  return supabase.storage.from(BUCKET).getPublicUrl(ruta).data.publicUrl;
}

function aProducto(fila: FilaProducto): Producto {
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
    destacado: fila.destacado ?? false,
    categoriaId: fila.categoria_id ?? null,
    stock: fila.stock ?? null,
    variantes: fila.variantes ?? [],
    rutas: fila.imagenes,
    imagenes: fila.imagenes.map(urlImagen),
    imagenesAlt: fila.imagenes_alt,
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
    destacado: datos.destacado,
    categoria_id: datos.categoriaId,
    stock: datos.stock,
    variantes: [...datos.variantes],
    imagenes: [...rutas],
    imagenes_alt: [...datos.imagenesAlt],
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
    destacado: datos.destacado,
    categoria_id: datos.categoriaId,
    stock: datos.stock,
    variantes: [...datos.variantes],
    imagenes: [...rutas],
    imagenes_alt: [...datos.imagenesAlt],
  };
}

// Agotado si lo marcó el administrador o si no queda inventario (en cada variante, si las tiene).
export function estaAgotado(
  producto: Pick<Producto, "disponibilidad" | "stock" | "variantes">,
): boolean {
  if (producto.disponibilidad === "agotado") return true;
  if (producto.variantes.length > 0)
    return producto.variantes.every((variante) => variante.stock === 0);
  return producto.stock === 0;
}

export { stockDeLinea } from "./stock-linea";

// Formato del administrador: "S:3, M:5, L" (sin número = sin control de inventario).
export function parsearVariantes(texto: string): Variante[] {
  return texto
    .split(",")
    .map((parte) => parte.trim())
    .filter(Boolean)
    .map((parte) => {
      const [nombre = "", stock, ...resto] = parte.split(":").map((valor) => valor.trim());
      if (resto.length > 0)
        throw new Error(`Variante no válida: "${parte}". Usa el formato Nombre:cantidad.`);
      return { nombre, stock: stock ? Number(stock) : null };
    });
}

export function textoVariantes(variantes: readonly Variante[]): string {
  return variantes
    .map((variante) =>
      variante.stock === null ? variante.nombre : `${variante.nombre}:${variante.stock}`,
    )
    .join(", ");
}

function filasPrueba(): FilaProducto[] {
  // En el servidor no hay localStorage: se usan los datos base.
  if (typeof localStorage === "undefined") return [...FILAS_PRUEBA];

  const guardado = localStorage.getItem(CLAVE_PRUEBA);
  return guardado ? JSON.parse(guardado) : [...FILAS_PRUEBA];
}

function guardarFilasPrueba(filas: FilaProducto[]): void {
  localStorage.setItem(CLAVE_PRUEBA, JSON.stringify(filas));
}

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function validar(datos: DatosProducto, rutas: readonly string[]): void {
  if (!datos.nombre.trim()) throw new Error("El nombre es obligatorio.");
  if (!Number.isFinite(datos.precio) || datos.precio < 0) {
    throw new Error("El precio debe ser un número mayor o igual a 0.");
  }
  if (!datos.descripcion.trim()) throw new Error("La descripción es obligatoria.");
  if (!SLUG.test(datos.slug))
    throw new Error("El enlace solo puede tener minúsculas, números y guiones.");
  if (datos.tituloSeo.length < 10 || datos.tituloSeo.length > 60) {
    throw new Error("El título SEO debe tener entre 10 y 60 caracteres.");
  }
  if (datos.descripcionSeo.length < 50 || datos.descripcionSeo.length > 160) {
    throw new Error("La descripción SEO debe tener entre 50 y 160 caracteres.");
  }
  if (!DISPONIBILIDADES.includes(datos.disponibilidad))
    throw new Error("Disponibilidad no válida.");
  if (datos.stock !== null && (!Number.isInteger(datos.stock) || datos.stock < 0)) {
    throw new Error("El inventario debe ser un número entero mayor o igual a 0, o quedar vacío.");
  }
  if (datos.variantes.length > 20) throw new Error("Un producto puede tener máximo 20 variantes.");
  if (datos.variantes.length > 0 && datos.stock !== null) {
    throw new Error("Con variantes, el inventario se indica en cada variante.");
  }
  if (datos.variantes.some((variante) => !variante.nombre.trim() || variante.nombre.length > 30)) {
    throw new Error("Cada variante debe tener entre 1 y 30 caracteres.");
  }
  if (
    datos.variantes.some(
      (variante) =>
        variante.stock !== null && (!Number.isInteger(variante.stock) || variante.stock < 0),
    )
  ) {
    throw new Error(
      "El inventario de cada variante debe ser un entero mayor o igual a 0, o quedar vacío.",
    );
  }
  const nombres = datos.variantes.map((variante) => variante.nombre);
  if (new Set(nombres).size !== nombres.length)
    throw new Error("Las variantes no pueden repetirse.");
  if (rutas.length === 0) throw new Error("Sube al menos una imagen.");
  if (rutas.length > MAX_IMAGENES) throw new Error(`Máximo ${MAX_IMAGENES} imágenes por producto.`);
  if (datos.imagenesAlt.length !== rutas.length || datos.imagenesAlt.some((alt) => !alt.trim())) {
    throw new Error("Cada imagen necesita un texto alternativo.");
  }
}

export async function obtenerProductos(tiendaId?: number): Promise<Producto[]> {
  if (MODO_PRUEBA)
    return filasPrueba()
      .sort((a, b) => a.id - b.id)
      .map(aProducto);

  const id = tiendaId ?? (await obtenerIdTiendaPrincipal());
  const { data, error } = await supabase
    .from("productos")
    .select(COLUMNAS)
    .eq("tienda_id", id)
    .order("id")
    .returns<FilaProducto[]>();

  if (error) throw new Error(`No se pudieron cargar los productos: ${error.message}`);
  return data.map(aProducto);
}

export async function obtenerProductosPorCategoria(categoriaId: number): Promise<Producto[]> {
  const productos = await obtenerProductos();
  return productos.filter((producto) => producto.categoriaId === categoriaId);
}

// Productos marcados como destacados, sin el indicado (por ejemplo, el que se está viendo).
export async function obtenerDestacados(limite: number, excluirId?: number): Promise<Producto[]> {
  const productos = await obtenerProductos();
  return productos
    .filter(
      (producto) => producto.destacado && producto.id !== excluirId && estaDisponible(producto),
    )
    .slice(0, limite);
}

// Un producto sin existencias no se promociona.
const estaDisponible = (producto: Producto): boolean => !estaAgotado(producto);

export async function obtenerProductosPorIds(ids: readonly number[]): Promise<Producto[]> {
  if (MODO_PRUEBA)
    return filasPrueba()
      .filter((fila) => ids.includes(fila.id))
      .map(aProducto);

  const tiendaId = await obtenerIdTiendaPrincipal();
  const { data, error } = await supabase
    .from("productos")
    .select(COLUMNAS)
    .eq("tienda_id", tiendaId)
    .in("id", ids)
    .returns<FilaProducto[]>();

  if (error) throw new Error(`No se pudieron cargar los productos: ${error.message}`);
  return data.map(aProducto);
}

export async function obtenerProductoPorSlug(slug: string): Promise<Producto | null> {
  if (MODO_PRUEBA) {
    const fila = filasPrueba().find((item) => item.slug === slug);
    return fila ? aProducto(fila) : null;
  }

  const tiendaId = await obtenerIdTiendaPrincipal();
  const { data, error } = await supabase
    .from("productos")
    .select(COLUMNAS)
    .eq("tienda_id", tiendaId)
    .eq("slug", slug)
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

  const ruta = `${crypto.randomUUID()}-1600.${extension}`;
  const miniatura = requerir(rutaMiniatura(ruta), "ruta de miniatura");
  const [original, pequena] = await Promise.all([
    optimizarImagen(archivo, MAX_LADO_IMAGEN),
    optimizarImagen(archivo, MAX_LADO_MINIATURA),
  ]);

  for (const [destino, blob] of [
    [ruta, original],
    [miniatura, pequena],
  ] as const) {
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(destino, blob, { contentType: "image/webp" });
    if (error) throw new Error(`No se pudo subir la imagen: ${error.message}`);
  }
  return ruta;
}

export async function eliminarImagenes(rutas: readonly string[]): Promise<void> {
  // En modo prueba las imágenes viven dentro del producto; no hay storage que limpiar.
  if (MODO_PRUEBA || rutas.length === 0) return;

  const conMiniaturas = rutas.flatMap((ruta) =>
    [ruta, rutaMiniatura(ruta)].filter((item): item is string => item !== null),
  );
  const { error } = await supabase.storage.from(BUCKET).remove(conMiniaturas);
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

  const { error } = await supabase.from("productos").insert(columnasDesdeDatos(datos, rutas));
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
      filasPrueba().map((fila) => (fila.id === id ? filaDesdeDatos(id, datos, rutas) : fila)),
    );
    return;
  }

  const { data, error } = await supabase
    .from("productos")
    .update(columnasDesdeDatos(datos, rutas))
    .eq("id", id)
    .select("id")
    .returns<{ id: number }[]>();

  if (error) throw new Error(`No se pudo actualizar el producto: ${error.message}`);
  requerir(data[0], `producto ${id} actualizado`);
}

// Asigna una categoría a varios productos (null = quitarla).
export async function asignarCategoria(
  ids: readonly number[],
  categoriaId: number | null,
): Promise<void> {
  if (ids.length === 0) return;

  if (MODO_PRUEBA) {
    guardarFilasPrueba(
      filasPrueba().map((fila) =>
        ids.includes(fila.id) ? { ...fila, categoria_id: categoriaId } : fila,
      ),
    );
    return;
  }

  const { error } = await supabase
    .from("productos")
    .update({ categoria_id: categoriaId })
    .in("id", [...ids]);
  if (error) throw new Error(`No se pudo asignar la categoría: ${error.message}`);
}

export async function eliminarProducto(producto: Producto): Promise<void> {
  if (MODO_PRUEBA) {
    guardarFilasPrueba(filasPrueba().filter((fila) => fila.id !== producto.id));
    return;
  }

  const { data, error } = await supabase
    .from("productos")
    .delete()
    .eq("id", producto.id)
    .select("id")
    .returns<{ id: number }[]>();

  if (error) throw new Error(`No se pudo eliminar el producto: ${error.message}`);
  requerir(data[0], `producto ${producto.id} eliminado`);

  await eliminarImagenes(producto.rutas);
}
