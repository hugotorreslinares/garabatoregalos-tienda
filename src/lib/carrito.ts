import { seleccionar } from './requerir';

export type ItemCarrito = { readonly id: number; readonly cantidad: number };

const CLAVE = 'carrito';

export function leerCarrito(): ItemCarrito[] {
  return JSON.parse(localStorage.getItem(CLAVE) ?? '[]');
}

function guardarCarrito(items: ItemCarrito[]): void {
  localStorage.setItem(CLAVE, JSON.stringify(items));
  actualizarBadge();
}

export function agregarAlCarrito(id: number, cantidad: number): void {
  const items = leerCarrito();
  const existente = items.find((item) => item.id === id);
  const actualizados = existente
    ? items.map((item) => (item.id === id ? { id, cantidad: item.cantidad + cantidad } : item))
    : [...items, { id, cantidad }];

  guardarCarrito(actualizados);
  pulsarBadge();
}

export function eliminarDelCarrito(id: number): void {
  guardarCarrito(leerCarrito().filter((item) => item.id !== id));
}

export function actualizarBadge(): void {
  const badge = seleccionar<HTMLElement>('[data-badge]');
  const total = leerCarrito().reduce((suma, item) => suma + item.cantidad, 0);
  badge.textContent = String(total);
  badge.hidden = total === 0;
}

function pulsarBadge(): void {
  const badge = seleccionar<HTMLElement>('[data-badge]');
  badge.classList.remove('pulso');
  void badge.offsetWidth;
  badge.classList.add('pulso');
}
