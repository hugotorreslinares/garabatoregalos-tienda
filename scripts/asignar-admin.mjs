// Uso: PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/asignar-admin.mjs correo@ejemplo.com
// Requiere Node 20.6 o superior para --env-file. Guardar la service role fuera del repositorio.
import { createClient } from "@supabase/supabase-js";

const correo = process.argv[2];
const url = process.env.PUBLIC_SUPABASE_URL;
const claveServicio = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!correo) {
  console.error("Falta el correo. Uso: node scripts/asignar-admin.mjs correo@ejemplo.com");
  process.exit(1);
}
if (!url || !claveServicio) {
  console.error("Faltan PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(1);
}

const supabase = createClient(url, claveServicio, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const { data, error } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
if (error) throw new Error(`No se pudieron listar los usuarios: ${error.message}`);

const usuario = data.users.find(
  (candidato) => candidato.email?.toLowerCase() === correo.toLowerCase(),
);
if (!usuario)
  throw new Error(
    `No existe un usuario con el correo ${correo}. Créalo en Authentication > Users.`,
  );

const { error: errorActualizar } = await supabase.auth.admin.updateUserById(usuario.id, {
  app_metadata: { ...usuario.app_metadata, rol: "admin" },
});
if (errorActualizar) throw new Error(`No se pudo asignar el rol: ${errorActualizar.message}`);

console.log(`Rol admin asignado a ${correo}. Cerrar sesión y volver a entrar para aplicarlo.`);
