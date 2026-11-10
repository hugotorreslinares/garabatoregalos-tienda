import { supabase } from './supabase';

export type Resena = {
  readonly autor: string;
  readonly calificacion: number;
  readonly comentario: string;
  readonly creadoEn: string;
};

const MODO_PRUEBA = import.meta.env.PUBLIC_MODO_PRUEBA === 'true';

export async function obtenerResenas(productoId: number): Promise<Resena[]> {
  if (MODO_PRUEBA) return [];

  const { data, error } = await supabase
    .from('resenas')
    .select('autor, calificacion, comentario, creado_en')
    .eq('producto_id', productoId)
    .order('creado_en', { ascending: false })
    .returns<{ autor: string; calificacion: number; comentario: string; creado_en: string }[]>();

  if (error) throw new Error(`No se pudieron cargar las reseñas: ${error.message}`);

  return data.map((fila) => ({
    autor: fila.autor,
    calificacion: fila.calificacion,
    comentario: fila.comentario,
    creadoEn: fila.creado_en,
  }));
}
