// Indica que hubo sesión en este navegador. Vive aparte de sesion.ts (que carga Supabase Auth)
// para poder consultarla antes de cargar nada.
const CLAVE_HINT = 'sesion-activa';

export function marcarSesion(activa: boolean): void {
  try {
    if (activa) {
      localStorage.setItem(CLAVE_HINT, '1');
    } else {
      localStorage.removeItem(CLAVE_HINT);
    }
  } catch (error) {
    // Sin almacenamiento solo se pierde la optimización: la sesión se detecta igual al cargar Supabase Auth.
    console.warn('No se pudo guardar la pista de sesión.', error);
  }
}

export function hayPistaDeSesion(): boolean {
  try {
    return localStorage.getItem(CLAVE_HINT) === '1';
  } catch (error) {
    console.warn('No se pudo leer la pista de sesión.', error);
    return false;
  }
}
