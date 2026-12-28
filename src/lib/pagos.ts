import { createHash, timingSafeEqual } from "node:crypto";

// Solo para código de servidor: usa claves secretas de Wompi.

export const MONEDA = "COP";
const URL_CHECKOUT = "https://checkout.wompi.co/p/";

export type EstadoPedido = "pendiente" | "pagado" | "rechazado" | "error";

type TransaccionWompi = {
  readonly id: string;
  readonly status: string;
  readonly amount_in_cents: number;
  readonly reference: string;
};

export type EventoWompi = {
  readonly event: string;
  readonly data: { readonly transaction: TransaccionWompi };
  readonly timestamp: number;
  readonly signature: { readonly properties: readonly string[]; readonly checksum: string };
};

function sha256(texto: string): string {
  return createHash("sha256").update(texto).digest("hex");
}

export function nuevaReferencia(): string {
  return `GR-${crypto.randomUUID()}`;
}

// Firma de integridad de Web Checkout: SHA-256 de referencia + centavos + moneda + secreto.
export function firmaIntegridad(
  referencia: string,
  montoCentavos: number,
  secreto: string,
): string {
  return sha256(`${referencia}${montoCentavos}${MONEDA}${secreto}`);
}

type ParamsCheckout = {
  readonly llavePublica: string;
  readonly secretoIntegridad: string;
  readonly referencia: string;
  readonly montoCentavos: number;
  readonly urlRedireccion: string;
};

export function urlCheckout(params: ParamsCheckout): string {
  const url = new URL(URL_CHECKOUT);
  url.searchParams.set("public-key", params.llavePublica);
  url.searchParams.set("currency", MONEDA);
  url.searchParams.set("amount-in-cents", String(params.montoCentavos));
  url.searchParams.set("reference", params.referencia);
  url.searchParams.set(
    "signature:integrity",
    firmaIntegridad(params.referencia, params.montoCentavos, params.secretoIntegridad),
  );
  url.searchParams.set("redirect-url", params.urlRedireccion);
  return url.toString();
}

// Checksum del evento: valores de las propiedades indicadas + timestamp + secreto de eventos.
export function firmaEventoValida(evento: EventoWompi, secretoEventos: string): boolean {
  const valores = evento.signature.properties.map((ruta) =>
    ruta
      .split(".")
      .reduce<unknown>((objeto, clave) => (objeto as Record<string, unknown>)[clave], evento.data),
  );
  const esperado = Buffer.from(sha256(`${valores.join("")}${evento.timestamp}${secretoEventos}`));
  const recibido = Buffer.from(evento.signature.checksum);

  return esperado.length === recibido.length && timingSafeEqual(esperado, recibido);
}

export function estadoDesdeTransaccion(status: string): EstadoPedido | null {
  switch (status) {
    case "APPROVED":
      return "pagado";
    case "DECLINED":
    case "VOIDED":
    case "ERROR":
      return "rechazado";
    case "PENDING":
      return "pendiente";
    default:
      return null;
  }
}
