import type { EstadoPedido } from "./pagos";
import { supabase } from "./supabase";

export type ItemPedido = {
  readonly nombre: string;
  readonly cantidad: number;
  readonly precioUnitario: number;
};

export type Pedido = {
  readonly id: number;
  readonly referencia: string | null;
  readonly estado: EstadoPedido;
  readonly creadoEn: string;
  readonly total: number;
  readonly items: readonly ItemPedido[];
};

type FilaPedido = {
  readonly id: number;
  readonly referencia: string | null;
  readonly estado: EstadoPedido;
  readonly creado_en: string;
  readonly total: number;
  readonly pedido_items: readonly { nombre: string; cantidad: number; precio_unitario: number }[];
};

const MODO_PRUEBA = import.meta.env.PUBLIC_MODO_PRUEBA === "true";
const LIMITE_PEDIDOS = 5;

const PEDIDOS_PRUEBA: readonly Pedido[] = [
  {
    id: 1001,
    referencia: null,
    estado: "pagado",
    creadoEn: "2026-09-14T15:20:00Z",
    total: 7200,
    items: [{ nombre: "Lámpara Arco", cantidad: 3, precioUnitario: 2400 }],
  },
  {
    id: 1002,
    referencia: null,
    estado: "pendiente",
    creadoEn: "2026-10-02T11:05:00Z",
    total: 6450,
    items: [
      { nombre: "Silla Bloque", cantidad: 1, precioUnitario: 5800 },
      { nombre: "Vaso Cónico", cantidad: 1, precioUnitario: 650 },
    ],
  },
];

export async function obtenerPedidos(uid: string): Promise<Pedido[]> {
  if (MODO_PRUEBA) return [...PEDIDOS_PRUEBA];

  const { data, error } = await supabase
    .from("pedidos")
    .select(
      "id, referencia, estado, creado_en, total, pedido_items(nombre, cantidad, precio_unitario)",
    )
    .eq("user_id", uid)
    .order("creado_en", { ascending: false })
    .limit(LIMITE_PEDIDOS)
    .returns<FilaPedido[]>();

  if (error) throw new Error(`No se pudieron cargar los pedidos: ${error.message}`);

  return data.map((fila) => ({
    id: fila.id,
    referencia: fila.referencia,
    estado: fila.estado,
    creadoEn: fila.creado_en,
    total: fila.total,
    items: fila.pedido_items.map((item) => ({
      nombre: item.nombre,
      cantidad: item.cantidad,
      precioUnitario: item.precio_unitario,
    })),
  }));
}

// Un favorito es un producto con su variante ('' si no tiene).
export type Favorito = { readonly productoId: number; readonly variante: string };

const claveFavoritosPrueba = (uid: string): string => `favoritos-variantes-prueba:${uid}`;

function leerFavoritosPrueba(uid: string): Favorito[] {
  return JSON.parse(localStorage.getItem(claveFavoritosPrueba(uid)) ?? "[]");
}

function guardarFavoritosPrueba(uid: string, favoritos: Favorito[]): void {
  localStorage.setItem(claveFavoritosPrueba(uid), JSON.stringify(favoritos));
}

const esMismoFavorito = (favorito: Favorito, productoId: number, variante: string): boolean =>
  favorito.productoId === productoId && favorito.variante === variante;

export async function obtenerFavoritos(uid: string): Promise<Favorito[]> {
  if (MODO_PRUEBA) return leerFavoritosPrueba(uid);

  const { data, error } = await supabase
    .from("favoritos")
    .select("producto_id, variante")
    .eq("user_id", uid)
    .returns<{ producto_id: number; variante: string }[]>();

  if (error) throw new Error(`No se pudieron cargar los favoritos: ${error.message}`);
  return data.map((fila) => ({ productoId: fila.producto_id, variante: fila.variante }));
}

export async function agregarFavorito(
  uid: string,
  productoId: number,
  variante = "",
): Promise<void> {
  if (MODO_PRUEBA) {
    const favoritos = leerFavoritosPrueba(uid);
    if (!favoritos.some((favorito) => esMismoFavorito(favorito, productoId, variante))) {
      guardarFavoritosPrueba(uid, [...favoritos, { productoId, variante }]);
    }
    return;
  }

  const { error } = await supabase
    .from("favoritos")
    .upsert(
      { user_id: uid, producto_id: productoId, variante },
      { onConflict: "user_id,producto_id,variante", ignoreDuplicates: true },
    );

  if (error) throw new Error(`No se pudo agregar a favoritos: ${error.message}`);
}

export async function quitarFavorito(
  uid: string,
  productoId: number,
  variante = "",
): Promise<void> {
  if (MODO_PRUEBA) {
    guardarFavoritosPrueba(
      uid,
      leerFavoritosPrueba(uid).filter(
        (favorito) => !esMismoFavorito(favorito, productoId, variante),
      ),
    );
    return;
  }

  const { error } = await supabase
    .from("favoritos")
    .delete()
    .eq("user_id", uid)
    .eq("producto_id", productoId)
    .eq("variante", variante);

  if (error) throw new Error(`No se pudo quitar de favoritos: ${error.message}`);
}
