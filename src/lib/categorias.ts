import { memoriaTemporal } from "./memoria-temporal";
import { supabase } from "./supabase";
import { obtenerIdTiendaPrincipal } from "./tiendas";

export type Categoria = { readonly id: number; readonly nombre: string; readonly slug: string };

const MODO_PRUEBA = import.meta.env.PUBLIC_MODO_PRUEBA === "true";
const CLAVE_PRUEBA = "categorias-prueba";

function leerPrueba(): Categoria[] {
  // En el servidor no hay localStorage: no hay categorías en modo prueba.
  if (typeof localStorage === "undefined") return [];
  return JSON.parse(localStorage.getItem(CLAVE_PRUEBA) ?? "[]");
}

function guardarPrueba(categorias: Categoria[]): void {
  localStorage.setItem(CLAVE_PRUEBA, JSON.stringify(categorias));
}

// Igual que el enlace de los productos: minúsculas, sin tildes, guiones entre palabras.
export function slugify(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function cargarCategorias(): Promise<Categoria[]> {
  if (MODO_PRUEBA) return leerPrueba().sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

  const tiendaId = await obtenerIdTiendaPrincipal();
  const { data, error } = await supabase
    .from("categorias")
    .select("id, nombre, slug")
    .eq("tienda_id", tiendaId)
    .order("nombre")
    .returns<Categoria[]>();

  if (error) throw new Error(`No se pudieron cargar las categorías: ${error.message}`);
  return data;
}

const memoria = memoriaTemporal(cargarCategorias, 15_000);

export function obtenerCategorias(): Promise<Categoria[]> {
  return memoria.obtener();
}

export async function crearCategoria(nombre: string): Promise<void> {
  const limpio = nombre.trim();
  if (!limpio || limpio.length > 60)
    throw new Error("El nombre de la categoría debe tener entre 1 y 60 caracteres.");
  const slug = slugify(limpio);
  if (!slug) throw new Error("El nombre de la categoría necesita letras o números.");

  if (MODO_PRUEBA) {
    const categorias = leerPrueba();
    if (categorias.some((categoria) => categoria.slug === slug))
      throw new Error("Ya existe una categoría con ese nombre.");
    const id = Math.max(0, ...categorias.map((categoria) => categoria.id)) + 1;
    guardarPrueba([...categorias, { id, nombre: limpio, slug }]);
    return;
  }

  const { error } = await supabase.from("categorias").insert({ nombre: limpio, slug });
  if (error?.code === "23505") throw new Error("Ya existe una categoría con ese nombre.");
  if (error) throw new Error(`No se pudo crear la categoría: ${error.message}`);
}

export async function eliminarCategoria(id: number): Promise<void> {
  if (MODO_PRUEBA) {
    guardarPrueba(leerPrueba().filter((categoria) => categoria.id !== id));
    return;
  }

  const { error } = await supabase.from("categorias").delete().eq("id", id);
  if (error) throw new Error(`No se pudo eliminar la categoría: ${error.message}`);
}
