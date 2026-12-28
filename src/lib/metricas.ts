import { supabase } from "./supabase";

export type Metricas = {
  readonly pagados: number;
  readonly pendientes: number;
  readonly ventas: number;
  readonly ventasPorDia: readonly { readonly dia: string; readonly ventas: number }[];
};

type PedidoResumen = {
  readonly estado: string;
  readonly total: number | string;
  readonly creado_en: string;
};

// Fecha en formato AAAA-MM-DD (UTC), igual que el prefijo de creado_en.
const claveDia = (fecha: Date): string => fecha.toISOString().slice(0, 10);

export function calcularMetricas(
  pedidos: readonly PedidoResumen[],
  ahora: Date,
  dias = 7,
): Metricas {
  const pagados = pedidos.filter((pedido) => pedido.estado === "pagado");
  const sumar = (lista: readonly PedidoResumen[]): number =>
    lista.reduce((suma, p) => suma + Number(p.total), 0);

  const ventasPorDia = Array.from({ length: dias }, (_, indice) => {
    const dia = new Date(ahora);
    dia.setUTCDate(ahora.getUTCDate() - (dias - 1 - indice));
    const clave = claveDia(dia);
    return {
      dia: clave,
      ventas: sumar(pagados.filter((pedido) => pedido.creado_en.slice(0, 10) === clave)),
    };
  });

  return {
    pagados: pagados.length,
    pendientes: pedidos.filter((pedido) => pedido.estado === "pendiente").length,
    ventas: sumar(pagados),
    ventasPorDia,
  };
}

export async function obtenerMetricas(): Promise<Metricas> {
  // En modo prueba no hay base de datos: el resumen queda en cero.
  if (import.meta.env.PUBLIC_MODO_PRUEBA === "true") return calcularMetricas([], new Date());

  const { data, error } = await supabase
    .from("pedidos")
    .select("estado, total, creado_en")
    .returns<PedidoResumen[]>();
  if (error) throw new Error(`No se pudieron cargar las métricas: ${error.message}`);

  return calcularMetricas(data, new Date());
}
