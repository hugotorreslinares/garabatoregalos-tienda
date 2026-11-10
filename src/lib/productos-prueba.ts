import type { FilaProducto } from './productos';

// Datos locales para revisar diseno y flujos sin Supabase. Activo con PUBLIC_MODO_PRUEBA=true.
const imagenes = (etiqueta: string): string[] =>
  [1, 2, 3].map((n) => `https://placehold.co/800x1000/ffffff/000000?text=${etiqueta}+${n}`);

const altDe = (etiqueta: string): string[] => [1, 2, 3].map((n) => `${etiqueta} vista ${n}`);

export const FILAS_PRUEBA: readonly FilaProducto[] = [
  {
    id: 1,
    nombre: 'Lámpara Arco',
    slug: 'lampara-arco',
    precio: 2400,
    descripcion: 'Lámpara de mesa de acero negro mate. Base de mármol. Altura 60 cm.',
    titulo_seo: 'Lámpara Arco de mesa en acero negro',
    descripcion_seo: 'Lámpara de mesa de acero negro mate con base de mármol y 60 cm de altura. Diseño minimalista para sala o estudio.',
    sku: null,
    disponibilidad: 'en_existencia',
    imagenes: imagenes('Lampara'),
    imagenes_alt: altDe('Lámpara Arco'),
    faqs: [
      { pregunta: '¿De qué material es?', respuesta: 'Acero negro mate con base de mármol.', posicion: 0 },
      { pregunta: '¿Cuánto mide?', respuesta: 'Tiene 60 cm de altura.', posicion: 1 },
    ],
  },
  {
    id: 2,
    nombre: 'Silla Bloque',
    slug: 'silla-bloque',
    precio: 5800,
    descripcion: 'Silla de madera de nogal. Asiento sólido. Acabado mate.',
    titulo_seo: 'Silla Bloque de nogal con asiento sólido',
    descripcion_seo: 'Silla de madera de nogal con asiento sólido y acabado mate. Diseño minimalista para comedor o estudio.',
    sku: 'SB-001',
    disponibilidad: 'agotado',
    imagenes: imagenes('Silla'),
    imagenes_alt: altDe('Silla Bloque'),
  },
  {
    id: 3,
    nombre: 'Vaso Cónico',
    slug: 'vaso-conico',
    precio: 650,
    descripcion: 'Vaso de vidrio soplado. Capacidad 350 ml.',
    titulo_seo: 'Vaso cónico de vidrio soplado 350 ml',
    descripcion_seo: 'Vaso cónico de vidrio soplado con capacidad de 350 ml. Pieza sencilla para bebidas frías o calientes.',
    sku: null,
    disponibilidad: 'en_existencia',
    imagenes: imagenes('Vaso'),
    imagenes_alt: altDe('Vaso cónico'),
  },
  {
    id: 4,
    nombre: 'Mesa Lateral',
    slug: 'mesa-lateral',
    precio: 3200,
    descripcion: 'Mesa auxiliar de madera de fresno. Patas de metal negro.',
    titulo_seo: 'Mesa lateral de fresno con patas negras',
    descripcion_seo: 'Mesa auxiliar de madera de fresno con patas de metal negro. Ocupa poco espacio en sala o habitación.',
    sku: null,
    disponibilidad: 'en_existencia',
    imagenes: imagenes('Mesa'),
    imagenes_alt: altDe('Mesa lateral'),
  },
];
