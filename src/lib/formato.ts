import labels from '../labels.json';

const formateador = new Intl.NumberFormat(labels.locale, {
  style: 'currency',
  currency: labels.moneda,
});

const formateadorFecha = new Intl.DateTimeFormat(labels.locale, { dateStyle: 'medium' });

export function formatearPrecio(monto: number): string {
  return formateador.format(monto);
}

export function formatearFecha(iso: string): string {
  return formateadorFecha.format(new Date(iso));
}
