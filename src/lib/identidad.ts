// Verifica en el servidor el token de Firebase del cliente (accounts:lookup de Identity Toolkit).
// Solo para código de servidor.

export type Identidad = { readonly uid: string; readonly correo: string };

const MODO_PRUEBA = import.meta.env.PUBLIC_MODO_PRUEBA === 'true';
const PREFIJO_PRUEBA = 'prueba:';

export async function identidadDesdeAuthorization(encabezado: string | null): Promise<Identidad | null> {
  const token = encabezado?.startsWith('Bearer ') ? encabezado.slice('Bearer '.length) : null;
  if (!token) return null;

  if (MODO_PRUEBA && token.startsWith(PREFIJO_PRUEBA)) {
    const correo = token.slice(PREFIJO_PRUEBA.length);
    return correo ? { uid: token, correo } : null;
  }

  const apiKey = import.meta.env.PUBLIC_FIREBASE_API_KEY;
  const respuesta = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: token }),
    },
  );
  if (!respuesta.ok) return null;

  const datos = (await respuesta.json()) as { users?: { localId: string; email?: string }[] };
  const usuario = datos.users?.[0];
  return usuario?.email ? { uid: usuario.localId, correo: usuario.email } : null;
}
