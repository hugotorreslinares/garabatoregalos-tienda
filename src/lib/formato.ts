import type { Configuracion } from './configuracion';

export type Regional = Pick<Configuracion, 'moneda' | 'locale'>;

export function formatearPrecio(monto: number, regional: Regional): string {
  return new Intl.NumberFormat(regional.locale, {
    style: 'currency',
    currency: regional.moneda,
  }).format(monto);
}

export function formatearFecha(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(iso));
}
