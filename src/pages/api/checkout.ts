import type { APIRoute } from 'astro';
import { identidadDesdeAuthorization } from '../../lib/identidad';
import { nuevaReferencia, urlCheckout } from '../../lib/pagos';
import { obtenerProductosPorIds, type Producto } from '../../lib/productos';
import { requerir } from '../../lib/requerir';
import { supabaseServidor } from '../../lib/servidor-db';

const MAX_LINEAS = 50;
const MAX_CANTIDAD = 10;
const MODO_PRUEBA = import.meta.env.PUBLIC_MODO_PRUEBA === 'true';

type Linea = { readonly id: number; readonly cantidad: number };

type LineaPedido = {
  readonly producto: Producto;
  readonly cantidad: number;
};

function respuesta(cuerpo: Record<string, unknown>, estado: number): Response {
  return Response.json(cuerpo, { status: estado });
}

function esLinea(valor: unknown): valor is Linea {
  if (!valor || typeof valor !== 'object') return false;
  const { id, cantidad } = valor as Record<string, unknown>;
  return (
    Number.isInteger(id) &&
    Number.isInteger(cantidad) &&
    (id as number) > 0 &&
    (cantidad as number) >= 1 &&
    (cantidad as number) <= MAX_CANTIDAD
  );
}

function leerLineas(cuerpo: unknown): Linea[] | null {
  const items = (cuerpo as { items?: unknown } | null)?.items;
  if (!Array.isArray(items) || items.length < 1 || items.length > MAX_LINEAS) return null;
  if (!items.every(esLinea)) return null;

  const ids = new Set(items.map((linea) => linea.id));
  return ids.size === items.length ? items : null;
}

async function resolverLineas(lineas: readonly Linea[]): Promise<LineaPedido[] | string> {
  const productos = await obtenerProductosPorIds(lineas.map((linea) => linea.id));
  const porId = new Map(productos.map((producto) => [producto.id, producto]));
  const resueltas: LineaPedido[] = [];

  for (const linea of lineas) {
    const producto = porId.get(linea.id);
    if (!producto) return 'Un producto del carrito ya no existe.';
    if (producto.disponibilidad === 'agotado') return `"${producto.nombre}" está agotado.`;
    resueltas.push({ producto, cantidad: linea.cantidad });
  }
  return resueltas;
}

// Crea pedido e items. Si fallan los items, borra el pedido para no dejar pedidos huérfanos.
async function guardarPedido(
  userId: string,
  referencia: string,
  total: number,
  lineas: readonly LineaPedido[],
): Promise<void> {
  const db = supabaseServidor();
  const { data, error } = await db
    .from('pedidos')
    .insert({ user_id: userId, total, referencia, estado: 'pendiente' })
    .select('id')
    .single();
  if (error) throw new Error(`No se pudo crear el pedido: ${error.message}`);

  const { error: errorItems } = await db.from('pedido_items').insert(
    lineas.map(({ producto, cantidad }) => ({
      pedido_id: data.id,
      producto_id: producto.id,
      nombre: producto.nombre,
      cantidad,
      precio_unitario: producto.precio,
    })),
  );
  if (errorItems) {
    const { error: errorBorrado } = await db.from('pedidos').delete().eq('id', data.id);
    if (errorBorrado) console.error(`Pedido huérfano ${data.id}: ${errorBorrado.message}`);
    throw new Error(`No se pudieron guardar los items: ${errorItems.message}`);
  }
}

export const POST: APIRoute = async ({ request, url }) => {
  const identidad = await identidadDesdeAuthorization(request.headers.get('Authorization'));
  if (!identidad) return respuesta({ error: 'Inicia sesión para pagar.' }, 401);

  const lineas = leerLineas(await request.json().catch(() => null));
  if (!lineas) return respuesta({ error: 'El carrito no es válido.' }, 400);

  try {
    const resueltas = await resolverLineas(lineas);
    if (typeof resueltas === 'string') return respuesta({ error: resueltas }, 409);

    const total = resueltas.reduce((suma, { producto, cantidad }) => suma + producto.precio * cantidad, 0);
    const montoCentavos = Math.round(total * 100);
    const referencia = nuevaReferencia();
    const urlRedireccion = new URL(`/cuenta?pedido=${referencia}`, url.origin).toString();

    if (MODO_PRUEBA) {
      return respuesta({ url: `${urlRedireccion}&prueba=1` }, 200);
    }

    await guardarPedido(identidad.uid, referencia, total, resueltas);

    const urlPago = urlCheckout({
      llavePublica: requerir(import.meta.env.WOMPI_PUBLIC_KEY, 'WOMPI_PUBLIC_KEY'),
      secretoIntegridad: requerir(import.meta.env.WOMPI_INTEGRITY_SECRET, 'WOMPI_INTEGRITY_SECRET'),
      referencia,
      montoCentavos,
      urlRedireccion,
    });
    return respuesta({ url: urlPago }, 200);
  } catch (error) {
    console.error(error);
    return respuesta({ error: 'No se pudo iniciar el pago. Intenta de nuevo.' }, 500);
  }
};
