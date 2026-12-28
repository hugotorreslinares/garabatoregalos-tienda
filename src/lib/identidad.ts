// Verifica en el servidor el token de acceso de Supabase Auth del cliente. Solo para código de servidor.
import { supabaseServidor } from "./servidor-db";

export type Identidad = { readonly uid: string; readonly correo: string };

const MODO_PRUEBA = import.meta.env.PUBLIC_MODO_PRUEBA === "true";
const PREFIJO_PRUEBA = "prueba:";

export async function identidadDesdeAuthorization(
  encabezado: string | null,
): Promise<Identidad | null> {
  const token = encabezado?.startsWith("Bearer ") ? encabezado.slice("Bearer ".length) : null;
  if (!token) return null;

  if (MODO_PRUEBA && token.startsWith(PREFIJO_PRUEBA)) {
    const correo = token.slice(PREFIJO_PRUEBA.length);
    return correo ? { uid: token, correo } : null;
  }

  const { data, error } = await supabaseServidor().auth.getUser(token);
  if (error || !data.user?.email) return null;
  return { uid: data.user.id, correo: data.user.email };
}
