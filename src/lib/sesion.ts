import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { auth } from './firebase';

export type Usuario = { readonly uid: string; readonly correo: string };

const MODO_PRUEBA = import.meta.env.PUBLIC_MODO_PRUEBA === 'true';
const CLAVE_PRUEBA = 'sesion-prueba';
const EVENTO_PRUEBA = 'sesion-prueba-cambio';

function leerSesionPrueba(): Usuario | null {
  const correo = localStorage.getItem(CLAVE_PRUEBA);
  return correo ? { uid: `prueba:${correo}`, correo } : null;
}

export function observarSesion(callback: (usuario: Usuario | null) => void): () => void {
  if (MODO_PRUEBA) {
    const notificar = () => callback(leerSesionPrueba());
    window.addEventListener(EVENTO_PRUEBA, notificar);
    notificar();
    return () => window.removeEventListener(EVENTO_PRUEBA, notificar);
  }

  return onAuthStateChanged(auth, (usuario) =>
    callback(usuario?.email ? { uid: usuario.uid, correo: usuario.email } : null),
  );
}

export async function iniciarSesion(correo: string, clave: string): Promise<void> {
  if (MODO_PRUEBA) {
    localStorage.setItem(CLAVE_PRUEBA, correo);
    window.dispatchEvent(new Event(EVENTO_PRUEBA));
    return;
  }

  await signInWithEmailAndPassword(auth, correo, clave);
}

export async function cerrarSesion(): Promise<void> {
  if (MODO_PRUEBA) {
    localStorage.removeItem(CLAVE_PRUEBA);
    window.dispatchEvent(new Event(EVENTO_PRUEBA));
    return;
  }

  await signOut(auth);
}
