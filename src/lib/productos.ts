import { PRODUCTOS_PRUEBA } from './productos-prueba';
import { supabase } from './supabase';

export type Producto = {
  readonly id: number;
  readonly nombre: string;
  readonly precio: number;
  readonly descripcion: string;
  readonly imagenes: readonly string[];
};

const COLUMNAS = 'id, nombre, precio, descripcion, imagenes';
const MODO_PRUEBA = import.meta.env.PUBLIC_MODO_PRUEBA === 'true';

export async function obtenerProductos(): Promise<Producto[]> {
  if (MODO_PRUEBA) return [...PRODUCTOS_PRUEBA];

  const { data, error } = await supabase
    .from('productos')
    .select(COLUMNAS)
    .order('id')
    .returns<Producto[]>();

  if (error) throw new Error(`No se pudieron cargar los productos: ${error.message}`);
  return data;
}

export async function obtenerProductosPorIds(ids: readonly number[]): Promise<Producto[]> {
  if (MODO_PRUEBA) return PRODUCTOS_PRUEBA.filter((producto) => ids.includes(producto.id));

  const { data, error } = await supabase
    .from('productos')
    .select(COLUMNAS)
    .in('id', ids)
    .returns<Producto[]>();

  if (error) throw new Error(`No se pudieron cargar los productos: ${error.message}`);
  return data;
}
