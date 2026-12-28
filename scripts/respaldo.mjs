// Uso: PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... bun run respaldo
// Guarda cada tabla en respaldos/AAAA-MM-DD-HHMM/<tabla>.json (la carpeta respaldos/ está en .gitignore).
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";

const TABLAS = [
  "productos",
  "faqs",
  "resenas",
  "configuracion",
  "favoritos",
  "pedidos",
  "pedido_items",
];
const TAMANO_PAGINA = 1000;

const url = process.env.PUBLIC_SUPABASE_URL;
const claveServicio = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !claveServicio) {
  console.error("Faltan PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(1);
}

const supabase = createClient(url, claveServicio, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// PostgREST devuelve como máximo 1000 filas por consulta: se pagina hasta agotar la tabla.
async function leerTabla(tabla) {
  const filas = [];
  for (let desde = 0; ; desde += TAMANO_PAGINA) {
    const { data, error } = await supabase
      .from(tabla)
      .select("*")
      .range(desde, desde + TAMANO_PAGINA - 1);
    if (error) throw new Error(`No se pudo leer ${tabla}: ${error.message}`);
    filas.push(...data);
    if (data.length < TAMANO_PAGINA) return filas;
  }
}

const marca = new Date().toISOString().slice(0, 16).replace(/[-:]/g, "").replace("T", "-");
const carpeta = join(process.cwd(), "respaldos", marca);
mkdirSync(carpeta, { recursive: true });

for (const tabla of TABLAS) {
  const filas = await leerTabla(tabla);
  writeFileSync(join(carpeta, `${tabla}.json`), JSON.stringify(filas, null, 2), { mode: 0o600 });
  console.log(`${tabla}: ${filas.length} filas`);
}
console.log(`Respaldo guardado en ${carpeta}`);
