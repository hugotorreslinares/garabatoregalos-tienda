// Una línea se identifica por producto y variante ('' si el producto no tiene variantes).
export type ItemCarrito = {
  readonly id: number;
  readonly cantidad: number;
  readonly variante?: string;
};

const CLAVE = "carrito";
// Eventos de ventana: la cabecera (isla de React) los escucha para actualizar el contador.
export const EVENTO_CARRITO_CAMBIO = "carrito-cambio";
export const EVENTO_CARRITO_AGREGADO = "carrito-agregado";

export function leerCarrito(): ItemCarrito[] {
  return JSON.parse(localStorage.getItem(CLAVE) ?? "[]");
}

export function cantidadTotalCarrito(): number {
  return leerCarrito().reduce((suma, item) => suma + item.cantidad, 0);
}

function guardarCarrito(items: ItemCarrito[]): void {
  localStorage.setItem(CLAVE, JSON.stringify(items));
  window.dispatchEvent(new Event(EVENTO_CARRITO_CAMBIO));
}

const esMismaLinea = (item: ItemCarrito, id: number, variante: string): boolean =>
  item.id === id && (item.variante ?? "") === variante;

export function agregarAlCarrito(id: number, cantidad: number, variante = ""): void {
  const items = leerCarrito();
  const existente = items.find((item) => esMismaLinea(item, id, variante));
  const actualizados = existente
    ? items.map((item) =>
        esMismaLinea(item, id, variante) ? { ...item, cantidad: item.cantidad + cantidad } : item,
      )
    : [...items, { id, cantidad, variante }];

  guardarCarrito(actualizados);
  window.dispatchEvent(new Event(EVENTO_CARRITO_AGREGADO));
}

export function eliminarDelCarrito(id: number, variante = ""): void {
  guardarCarrito(leerCarrito().filter((item) => !esMismaLinea(item, id, variante)));
}

// Cambia la cantidad de una línea; una cantidad de 0 o menos la quita del carrito.
export function actualizarCantidad(id: number, cantidad: number, variante = ""): void {
  if (cantidad < 1) {
    eliminarDelCarrito(id, variante);
    return;
  }
  guardarCarrito(
    leerCarrito().map((item) => (esMismaLinea(item, id, variante) ? { ...item, cantidad } : item)),
  );
}
