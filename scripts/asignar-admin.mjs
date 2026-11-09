// Uso: GOOGLE_APPLICATION_CREDENTIALS=/ruta/cuenta-servicio.json node scripts/asignar-admin.mjs correo@ejemplo.com
import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const correo = process.argv[2];

if (!correo) {
  console.error('Falta el correo. Uso: node scripts/asignar-admin.mjs correo@ejemplo.com');
  process.exit(1);
}

initializeApp({ credential: applicationDefault() });

const auth = getAuth();
const usuario = await auth.getUserByEmail(correo);
// 'role: authenticated' hace que Supabase trate el token como usuario autenticado (no anon).
await auth.setCustomUserClaims(usuario.uid, { role: 'authenticated', rol: 'admin' });

console.log(`Rol admin asignado a ${correo}. Cerrar sesión y volver a entrar para aplicarlo.`);
