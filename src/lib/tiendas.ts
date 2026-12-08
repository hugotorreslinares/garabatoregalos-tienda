import { memoriaTemporal } from './memoria-temporal';
import { supabase } from './supabase';

export const SLUG_TIENDA_PRINCIPAL = 'principal';

const MODO_PRUEBA = import.meta.env.PUBLIC_MODO_PRUEBA === 'true';

// Id de la tienda principal. Se resuelve una vez y se guarda 5 minutos en el servidor.
async function cargarIdTiendaPrincipal(): Promise<number> {
  if (MODO_PRUEBA) return 1;

  const { data, error } = await supabase
    .from('tiendas')
    .select('id')
    .eq('slug', SLUG_TIENDA_PRINCIPAL)
    .single<{ id: number }>();

  if (error) throw new Error(`No se pudo cargar la tienda principal: ${error.message}`);
  return data.id;
}

const memoriaIdPrincipal = memoriaTemporal(cargarIdTiendaPrincipal, 300_000);

export function obtenerIdTiendaPrincipal(): Promise<number> {
  return memoriaIdPrincipal.obtener();
}
