import { supabase } from './supabase';
import { marcarSesion } from './pista-sesion';

export type Usuario = {
  readonly uid: string;
  readonly correo: string;
  readonly esAdmin: boolean;
};

const MODO_PRUEBA = import.meta.env.PUBLIC_MODO_PRUEBA === 'true';
const CLAVE_PRUEBA = 'sesion-prueba';
const EVENTO_PRUEBA = 'sesion-prueba-cambio';

function leerSesionPrueba(): Usuario | null {
  const correo = localStorage.getItem(CLAVE_PRUEBA);
  return correo ? { uid: `prueba:${correo}`, correo, esAdmin: correo.startsWith('admin') } : null;
}

// El rol 'admin' vive en app_metadata; el hook de acceso lo copia al claim 'rol' del token (ver supabase/migracion-auth.sql).
export function observarSesion(callback: (usuario: Usuario | null) => void): () => void {
  if (MODO_PRUEBA) {
    const notificar = () => {
      const usuario = leerSesionPrueba();
      marcarSesion(usuario !== null);
      callback(usuario);
    };
    window.addEventListener(EVENTO_PRUEBA, notificar);
    notificar();
    return () => window.removeEventListener(EVENTO_PRUEBA, notificar);
  }

  const { data } = supabase.auth.onAuthStateChange((_evento, sesion) => {
    const usuario = sesion?.user;
    marcarSesion(usuario !== undefined);
    if (!usuario?.email) {
      callback(null);
      return;
    }
    callback({
      uid: usuario.id,
      correo: usuario.email,
      esAdmin: usuario.app_metadata?.rol === 'admin',
    });
  });

  return () => data.subscription.unsubscribe();
}

export async function iniciarSesion(correo: string, clave: string): Promise<void> {
  if (MODO_PRUEBA) {
    localStorage.setItem(CLAVE_PRUEBA, correo);
    window.dispatchEvent(new Event(EVENTO_PRUEBA));
    return;
  }

  const { error } = await supabase.auth.signInWithPassword({ email: correo, password: clave });
  if (error) throw new Error(`No se pudo iniciar sesión: ${error.message}`);
}

// Token que el servidor verifica en /api/checkout (ver src/lib/identidad.ts).
export async function obtenerTokenSesion(): Promise<string | null> {
  if (MODO_PRUEBA) {
    const correo = localStorage.getItem(CLAVE_PRUEBA);
    return correo ? `prueba:${correo}` : null;
  }

  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

export async function cerrarSesion(): Promise<void> {
  if (MODO_PRUEBA) {
    localStorage.removeItem(CLAVE_PRUEBA);
    window.dispatchEvent(new Event(EVENTO_PRUEBA));
    return;
  }

  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(`No se pudo cerrar sesión: ${error.message}`);
}

// La URL de redirección debe estar en la lista de URL permitidas de Supabase Auth.
export async function solicitarRecuperacion(correo: string, redireccion: string): Promise<void> {
  if (MODO_PRUEBA) return;

  const { error } = await supabase.auth.resetPasswordForEmail(correo, { redirectTo: redireccion });
  if (error) throw new Error(`No se pudo enviar el correo: ${error.message}`);
}

// El enlace del correo deja una sesión temporal que permite cambiar la contraseña.
export async function tieneSesionDeRecuperacion(): Promise<boolean> {
  if (MODO_PRUEBA) return false;

  const { data } = await supabase.auth.getSession();
  return data.session !== null;
}

export async function cambiarClave(clave: string): Promise<void> {
  if (MODO_PRUEBA) return;

  const { error } = await supabase.auth.updateUser({ password: clave });
  if (error) throw new Error(`No se pudo cambiar la contraseña: ${error.message}`);
}
