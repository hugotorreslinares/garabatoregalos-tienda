// Consulta de estado de un pedido por su referencia, para la página que ve el cliente después de pagar.
// Solo devuelve estado, total y fecha: nunca datos personales. Solo para código de servidor.
import type { EstadoPedido } from "./pagos";
import { supabaseServidor } from "./servidor-db";

export type PedidoPublico = {
  readonly referencia: string;
  readonly estado: EstadoPedido;
  readonly total: number;
  readonly creadoEn: string;
};

type FilaPedido = { referencia: string; estado: EstadoPedido; total: number; creado_en: string };

const FORMATO_REFERENCIA = /^GR-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export async function obtenerPedidoPublico(referencia: string): Promise<PedidoPublico | null> {
  if (!FORMATO_REFERENCIA.test(referencia)) return null;

  const { data, error } = await supabaseServidor()
    .from("pedidos")
    .select("referencia, estado, total, creado_en")
    .eq("referencia", referencia)
    .limit(1)
    .returns<FilaPedido[]>();

  if (error) throw new Error(`No se pudo consultar el pedido: ${error.message}`);
  const fila = data[0];
  return fila
    ? {
        referencia: fila.referencia,
        estado: fila.estado,
        total: fila.total,
        creadoEn: fila.creado_en,
      }
    : null;
}
