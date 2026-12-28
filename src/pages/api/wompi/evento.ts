import type { APIRoute } from "astro";
import { estadoDesdeTransaccion, firmaEventoValida, type EventoWompi } from "../../../lib/pagos";
import { requerir } from "../../../lib/requerir";
import { supabaseServidor } from "../../../lib/servidor-db";

const EVENTO_TRANSACCION = "transaction.updated";

function esEventoWompi(valor: unknown): valor is EventoWompi {
  const evento = valor as Partial<EventoWompi> | null;
  return Boolean(
    evento?.data?.transaction && evento.signature && typeof evento.timestamp === "number",
  );
}

export const POST: APIRoute = async ({ request }) => {
  const cuerpo: unknown = await request.json().catch(() => null);
  if (!esEventoWompi(cuerpo)) return new Response("Evento inválido.", { status: 400 });

  const secreto = requerir(import.meta.env.WOMPI_EVENTS_SECRET, "WOMPI_EVENTS_SECRET");
  if (!firmaEventoValida(cuerpo, secreto)) return new Response("Firma inválida.", { status: 401 });
  if (cuerpo.event !== EVENTO_TRANSACCION) return new Response(null, { status: 200 });

  const transaccion = cuerpo.data.transaction;
  const estado = estadoDesdeTransaccion(transaccion.status);
  if (!estado) return new Response(null, { status: 200 });

  try {
    const db = supabaseServidor();
    const { data: pedido, error } = await db
      .from("pedidos")
      .select("id, total, estado")
      .eq("referencia", transaccion.reference)
      .maybeSingle();
    if (error) throw new Error(`No se pudo leer el pedido: ${error.message}`);
    if (!pedido) return new Response("Pedido no encontrado.", { status: 404 });

    // Evento repetido de un pedido ya pagado: no cambiar nada.
    if (pedido.estado === "pagado") return new Response(null, { status: 200 });

    const montoCoincide = transaccion.amount_in_cents === Math.round(Number(pedido.total) * 100);
    const estadoFinal = montoCoincide ? estado : "error";

    // Estado y descuento de inventario en una sola transacción (función registrar_pago).
    const { error: errorActualizar } = await db.rpc("registrar_pago", {
      p_pedido_id: pedido.id,
      p_estado: estadoFinal,
      p_transaccion_id: transaccion.id,
    });
    if (errorActualizar)
      throw new Error(`No se pudo registrar el pago: ${errorActualizar.message}`);

    if (!montoCoincide)
      console.error(`Monto no coincide en pedido ${pedido.id} (transacción ${transaccion.id})`);
    return new Response(null, { status: 200 });
  } catch (error) {
    console.error(error);
    return new Response("Error interno.", { status: 500 });
  }
};
