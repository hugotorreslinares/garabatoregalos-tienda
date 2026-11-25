import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { auth } from './firebase';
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

  // El claim 'rol' lo asigna scripts/asignar-admin.mjs; se aplica al renovar el token.
  return onAuthStateChanged(auth, async (usuario) => {
    if (!usuario?.email) {
      marcarSesion(false);
      callback(null);
      return;
    }

    const { claims } = await usuario.getIdTokenResult();
    marcarSesion(true);
    callback({ uid: usuario.uid, correo: usuario.email, esAdmin: claims.rol === 'admin' });
  });
}

export async function iniciarSesion(correo: string, clave: string): Promise<void> {
  if (MODO_PRUEBA) {
    localStorage.setItem(CLAVE_PRUEBA, correo);
    window.dispatchEvent(new Event(EVENTO_PRUEBA));
    return;
  }

  await signInWithEmailAndPassword(auth, correo, clave);
}

// Token que el servidor verifica en /api/checkout (ver src/lib/identidad.ts).
export async function obtenerTokenSesion(): Promise<string | null> {
  if (MODO_PRUEBA) {
    const correo = localStorage.getItem(CLAVE_PRUEBA);
    return correo ? `prueba:${correo}` : null;
  }

  return (await auth.currentUser?.getIdToken()) ?? null;
}

export async function cerrarSesion(): Promise<void> {
  if (MODO_PRUEBA) {
    localStorage.removeItem(CLAVE_PRUEBA);
    window.dispatchEvent(new Event(EVENTO_PRUEBA));
    return;
  }

  await signOut(auth);
}
