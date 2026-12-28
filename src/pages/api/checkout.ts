import type { APIRoute } from "astro";
import { identidadDesdeAuthorization } from "../../lib/identidad";
import { nuevaReferencia, urlCheckout } from "../../lib/pagos";
import { leerComprador, type Comprador } from "../../lib/comprador";
import {
  estaAgotado,
  obtenerProductosPorIds,
  stockDeLinea,
  type Producto,
} from "../../lib/productos";
import { requerir } from "../../lib/requerir";
import { supabaseServidor } from "../../lib/servidor-db";

const MAX_LINEAS = 50;
const MAX_CANTIDAD = 10;
const MODO_PRUEBA = import.meta.env.PUBLIC_MODO_PRUEBA === "true";

type Linea = { readonly id: number; readonly cantidad: number; readonly variante: string };

type LineaPedido = {
  readonly producto: Producto;
  readonly cantidad: number;
  readonly variante: string;
};

function respuesta(cuerpo: Record<string, unknown>, estado: number): Response {
  return Response.json(cuerpo, { status: estado });
}

function esLinea(valor: unknown): valor is Linea {
  if (!valor || typeof valor !== "object") return false;
  const { id, cantidad, variante } = valor as Record<string, unknown>;
  return (
    Number.isInteger(id) &&
    Number.isInteger(cantidad) &&
    (id as number) > 0 &&
    (cantidad as number) >= 1 &&
    (cantidad as number) <= MAX_CANTIDAD &&
    typeof variante === "string" &&
    variante.length <= 30
  );
}

function leerLineas(cuerpo: unknown): Linea[] | null {
  const items = (cuerpo as { items?: unknown } | null)?.items;
  if (!Array.isArray(items) || items.length < 1 || items.length > MAX_LINEAS) return null;
  if (!items.every(esLinea)) return null;

  // Un mismo producto puede aparecer varias veces, pero no con la misma variante.
  const lineasUnicas = new Set(items.map((linea) => `${linea.id}|${linea.variante}`));
  return lineasUnicas.size === items.length ? items : null;
}

async function resolverLineas(lineas: readonly Linea[]): Promise<LineaPedido[] | string> {
  const productos = await obtenerProductosPorIds(lineas.map((linea) => linea.id));
  const porId = new Map(productos.map((producto) => [producto.id, producto]));
  const resueltas: LineaPedido[] = [];

  for (const linea of lineas) {
    const producto = porId.get(linea.id);
    if (!producto) return "Un producto del carrito ya no existe.";
    if (estaAgotado(producto)) return `"${producto.nombre}" está agotado.`;
    const varianteValida =
      producto.variantes.length > 0
        ? producto.variantes.some((variante) => variante.nombre === linea.variante)
        : linea.variante === "";
    if (!varianteValida) return `Elige una variante válida para "${producto.nombre}".`;
    const stock = stockDeLinea(producto, linea.variante);
    if (stock !== null && linea.cantidad > stock) {
      return `Solo quedan ${stock} de "${producto.nombre}".`;
    }
    resueltas.push({ producto, cantidad: linea.cantidad, variante: linea.variante });
  }
  return resueltas;
}

// Pedido e items en una sola transacción (RPC crear_pedido). false si otra compra agotó el stock antes.
async function crearPedido(
  userId: string | null,
  referencia: string,
  total: number,
  lineas: readonly LineaPedido[],
  comprador: Comprador | null,
): Promise<boolean> {
  const { error } = await supabaseServidor().rpc("crear_pedido", {
    p_user_id: userId,
    p_referencia: referencia,
    p_total: total,
    p_cliente: comprador,
    p_lineas: lineas.map(({ producto, cantidad, variante }) => ({
      producto_id: producto.id,
      nombre: variante ? `${producto.nombre} (${variante})` : producto.nombre,
      variante,
      cantidad,
      precio_unitario: producto.precio,
    })),
  });
  if (error?.message.includes("Sin stock suficiente")) return false;
  if (error) throw new Error(`No se pudo crear el pedido: ${error.message}`);
  return true;
}

export const POST: APIRoute = async ({ request, url }) => {
  const cuerpo = await request.json().catch(() => null);
  const lineas = leerLineas(cuerpo);
  if (!lineas) return respuesta({ error: "El carrito no es válido." }, 400);

  // Con sesión, el pedido queda asociado a la cuenta; sin sesión, a los datos que escribe el cliente.
  const identidad = await identidadDesdeAuthorization(request.headers.get("Authorization"));
  let comprador: Comprador | null = null;
  if (!identidad) {
    const datos = leerComprador((cuerpo as { cliente?: unknown } | null)?.cliente);
    if (typeof datos === "string") return respuesta({ error: datos }, 400);
    comprador = datos;
  }

  try {
    const resueltas = await resolverLineas(lineas);
    if (typeof resueltas === "string") return respuesta({ error: resueltas }, 409);

    const total = resueltas.reduce(
      (suma, { producto, cantidad }) => suma + producto.precio * cantidad,
      0,
    );
    const montoCentavos = Math.round(total * 100);
    const referencia = nuevaReferencia();
    const urlRedireccion = new URL(`/pedido/${referencia}`, url.origin).toString();

    if (MODO_PRUEBA) {
      return respuesta({ url: `${urlRedireccion}?prueba=1` }, 200);
    }

    const creado = await crearPedido(
      identidad?.uid ?? null,
      referencia,
      total,
      resueltas,
      comprador,
    );
    if (!creado) {
      return respuesta(
        { error: "Alguno de los productos ya no tiene stock suficiente. Revisa tu carrito." },
        409,
      );
    }

    const urlPago = urlCheckout({
      llavePublica: requerir(import.meta.env.WOMPI_PUBLIC_KEY, "WOMPI_PUBLIC_KEY"),
      secretoIntegridad: requerir(import.meta.env.WOMPI_INTEGRITY_SECRET, "WOMPI_INTEGRITY_SECRET"),
      referencia,
      montoCentavos,
      urlRedireccion,
    });
    return respuesta({ url: urlPago }, 200);
  } catch (error) {
    console.error(error);
    return respuesta({ error: "No se pudo iniciar el pago. Intenta de nuevo." }, 500);
  }
};
