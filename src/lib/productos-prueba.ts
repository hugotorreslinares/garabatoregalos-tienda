import type { FilaProducto } from './productos';

// Datos locales para revisar diseno y flujos sin Supabase. Activo con PUBLIC_MODO_PRUEBA=true.
const imagenes = (etiqueta: string): string[] =>
  [1, 2, 3].map((n) => `https://placehold.co/800x1000/ffffff/000000?text=${etiqueta}+${n}`);

export const FILAS_PRUEBA: readonly FilaProducto[] = [
  { id: 1, nombre: 'Lámpara Arco', precio: 2400, descripcion: 'Lámpara de mesa de acero negro mate. Base de mármol. Altura 60 cm.', imagenes: imagenes('Lampara') },
  { id: 2, nombre: 'Silla Bloque', precio: 5800, descripcion: 'Silla de madera de nogal. Asiento sólido. Acabado mate.', imagenes: imagenes('Silla') },
  { id: 3, nombre: 'Vaso Cónico', precio: 650, descripcion: 'Vaso de vidrio soplado. Capacidad 350 ml.', imagenes: imagenes('Vaso') },
  { id: 4, nombre: 'Mesa Lateral', precio: 3200, descripcion: 'Mesa auxiliar de madera de fresno. Patas de metal negro.', imagenes: imagenes('Mesa') },
];
