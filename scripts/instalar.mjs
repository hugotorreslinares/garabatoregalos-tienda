// Uso: bun run instalar
// Asistente interactivo: pide las llaves mínimas, valida el formato, prueba Supabase y escribe .env.
import { execFile } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const ejecutar = promisify(execFile);
const carpetaScripts = dirname(fileURLToPath(import.meta.url));
const rl = createInterface({ input: process.stdin, output: process.stdout });

const validarHttps = (valor) => {
  try {
    const url = new URL(valor);
    return url.protocol === "https:" || url.hostname === "localhost"
      ? null
      : "Debe empezar con https://";
  } catch {
    return "URL no válida.";
  }
};

const validarUrlSupabase = (valor) => {
  const error = validarHttps(valor);
  if (error) return error;
  return new URL(valor).hostname.endsWith(".supabase.co") ? null : "Debe terminar en .supabase.co";
};

const validarClaveAnon = (valor) =>
  /^(eyJ[\w-]+\.[\w-]+\.[\w-]+|sb_publishable_\S+)$/.test(valor)
    ? null
    : "Formato no reconocido. Copia la clave anon (o publishable) completa.";

const validarClaveServicio = (valor) =>
  /^(eyJ[\w-]+\.[\w-]+\.[\w-]+|sb_secret_\S+)$/.test(valor)
    ? null
    : "Formato no reconocido. Copia la clave service_role (o secret) completa.";

const validarCorreo = (valor) => (/^\S+@\S+\.\S+$/.test(valor) ? null : "Correo no válido.");

/** Pregunta hasta obtener un valor válido. Con `opcional`, un Enter vacío devuelve ''. */
async function preguntar(texto, { defecto = "", validar, opcional = false } = {}) {
  const sufijo = defecto ? ` [${defecto}]` : "";
  for (;;) {
    const respuesta = (await rl.question(`${texto}${sufijo}: `)).trim() || defecto;
    if (!respuesta && opcional) return "";
    if (!respuesta) {
      console.log("  Este dato es obligatorio.");
      continue;
    }
    const error = validar?.(respuesta);
    if (!error) return respuesta;
    console.log(`  ${error}`);
  }
}

async function confirmar(texto, defecto = false) {
  const respuesta = (await rl.question(`${texto} (${defecto ? "S/n" : "s/N"}): `))
    .trim()
    .toLowerCase();
  if (!respuesta) return defecto;
  return respuesta.startsWith("s");
}

/** Prueba la conexión y que existan las tablas y claves que necesita la tienda. */
async function probarSupabase(url, claveAnon) {
  const respuesta = await fetch(
    `${url}/rest/v1/configuracion?select=clave&clave=eq.titulo_catalogo`,
    {
      headers: { apikey: claveAnon, Authorization: `Bearer ${claveAnon}` },
    },
  ).catch((error) => ({ error }));

  if (respuesta.error) return `No se pudo conectar con Supabase: ${respuesta.error.message}`;
  if (!respuesta.ok) {
    const detalle = (await respuesta.text()).slice(0, 200);
    return `Supabase respondió ${respuesta.status}. ¿Ejecutaste schema.sql? Detalle: ${detalle}`;
  }
  const filas = await respuesta.json();
  if (filas.length === 0) {
    return "Las tablas existen, pero falta migracion-auth.sql (claves de configuración nuevas).";
  }
  return null;
}

function escribirEnv(valores) {
  const lineas = Object.entries(valores).map(([clave, valor]) => `${clave}=${valor}`);
  writeFileSync(join(process.cwd(), ".env"), `${lineas.join("\n")}\n`, { mode: 0o600 });
}

async function asignarAdmin(correo, valores) {
  try {
    await ejecutar("node", [join(carpetaScripts, "asignar-admin.mjs"), correo], {
      env: {
        ...process.env,
        PUBLIC_SUPABASE_URL: valores.PUBLIC_SUPABASE_URL,
        SUPABASE_SERVICE_ROLE_KEY: valores.SUPABASE_SERVICE_ROLE_KEY,
      },
    });
    console.log(`  Rol admin asignado a ${correo}.`);
  } catch (error) {
    console.log(`  No se asignó el admin: ${error.stderr || error.message}`.trim());
    console.log(
      "  Crea el usuario en Authentication > Users y corre: bun run admin:asignar " + correo,
    );
  }
}

async function main() {
  console.log("Asistente de instalación de la tienda. Enter acepta el valor entre corchetes.\n");

  if (existsSync(".env") && !(await confirmar("Ya existe .env. ¿Sobrescribirlo?", false))) {
    console.log("Sin cambios.");
    return;
  }

  if (
    !(await confirmar(
      "¿Usar Supabase? (No inicia la tienda en modo prueba, sin base de datos)",
      true,
    ))
  ) {
    escribirEnv({ PUBLIC_MODO_PRUEBA: "true", PUBLIC_SITE_URL: "http://localhost:4321" });
    console.log("\nListo: modo prueba en .env. Corre: bun run dev");
    return;
  }

  const valores = {
    PUBLIC_MODO_PRUEBA: "false",
    PUBLIC_SUPABASE_URL: await preguntar("URL del proyecto Supabase (Project Settings > API)", {
      validar: validarUrlSupabase,
    }),
    PUBLIC_SUPABASE_ANON_KEY: await preguntar("Clave anon / publishable", {
      validar: validarClaveAnon,
    }),
    PUBLIC_SITE_URL: await preguntar("URL pública de la tienda", {
      defecto: "http://localhost:4321",
      validar: validarHttps,
    }),
    SUPABASE_SERVICE_ROLE_KEY: await preguntar("Clave service_role / secret (solo servidor)", {
      validar: validarClaveServicio,
    }),
  };

  const correoAdmin = await preguntar("Correo del administrador (opcional)", {
    opcional: true,
    validar: validarCorreo,
  });

  const usarWompi = await confirmar(
    "¿Configurar pagos con Wompi ahora? (puedes hacerlo después)",
    false,
  );
  Object.assign(valores, {
    WOMPI_PUBLIC_KEY: usarWompi
      ? await preguntar("Llave pública Wompi (pub_test_… o pub_prod_…)", { opcional: true })
      : "",
    WOMPI_INTEGRITY_SECRET: usarWompi
      ? await preguntar("Secreto de integridad Wompi", { opcional: true })
      : "",
    WOMPI_EVENTS_SECRET: usarWompi
      ? await preguntar("Secreto de eventos Wompi", { opcional: true })
      : "",
  });

  console.log("\nProbando Supabase...");
  const problema = await probarSupabase(
    valores.PUBLIC_SUPABASE_URL,
    valores.PUBLIC_SUPABASE_ANON_KEY,
  );
  if (problema) {
    console.log(`  Aviso: ${problema}`);
    console.log(
      "  Se guarda .env igualmente; corrige el punto y vuelve a correr bun run instalar.",
    );
  } else {
    console.log("  Conexión y tablas correctas.");
  }

  escribirEnv(valores);
  console.log("\n.env escrito (permisos 600, ignorado por git).");

  if (correoAdmin && !problema) {
    await asignarAdmin(correoAdmin, valores);
  }

  console.log(`
Siguientes pasos:
  1. bun run dev  (comprobar en local)
  2. Vercel: copia estas variables en Settings > Environment Variables (Production).
     Guía completa: docs/NUEVA-TIENDA.md, paso 6.
  3. Tras desplegar, configura la tienda en /admin.`);
}

// Si la entrada se cierra (Ctrl+D o pipe agotado), las preguntas pendientes nunca resuelven: salir con error.
let terminado = false;
rl.on("close", () => {
  if (terminado) return;
  console.error("\nEntrada cerrada antes de terminar. No se escribió .env.");
  process.exit(1);
});

try {
  await main();
  terminado = true;
} catch (error) {
  console.error(`\nError: ${error.message}`);
  process.exitCode = 1;
} finally {
  rl.close();
}
