import { optimizarImagen } from "./imagenes";
import { memoriaTemporal } from "./memoria-temporal";
import { requerir } from "./requerir";
import { supabase } from "./supabase";
import { obtenerIdTiendaPrincipal } from "./tiendas";
import { FUENTES_HERO } from "./tipografia";
import { CLAVES_TEMA } from "./temas";

export type Negocio = {
  readonly nombre: string;
  readonly ciudad: string;
  readonly correo: string;
  readonly telefono: string;
  readonly redes: readonly string[];
};

export type UnidadTexto = "px" | "em";

// Sección de presentación de la portada: imagen de fondo y texto superpuesto.
export type Hero = {
  // Ruta en el bucket 'sitio' (en modo prueba, data URL) o null: sin imagen no se muestra.
  readonly imagen: string | null;
  readonly texto: string;
  // Clave de FUENTES_HERO en tipografia.ts.
  readonly fuente: string;
  readonly tamano: { readonly valor: number; readonly unidad: UnidadTexto };
  // Altura de la sección en píxeles, en escritorio (768px o más) y en móvil.
  readonly alturaEscritorio: number;
  readonly alturaMovil: number;
  // Ruta interna (/carrito) o URL https://. Vacío = el texto no es un enlace.
  readonly enlace: string;
};

// Imagen del carrusel de la portada. El carrusel solo se muestra si hay diapositivas.
export type Diapositiva = {
  readonly ruta: string;
  readonly alt: string;
  // Ruta interna o URL https://. Vacío = la imagen no es un enlace.
  readonly enlace: string;
  // Texto que se muestra bajo la imagen. Vacío = sin texto.
  readonly texto: string;
};

export type Configuracion = {
  readonly moneda: string;
  readonly locale: string;
  readonly resenasActivas: boolean;
  readonly negocio: Negocio;
  readonly titulo: string;
  // Ruta en el bucket 'sitio' (en modo prueba, data URL) o null si no hay logo.
  readonly logo: string | null;
  readonly cssAdicional: string;
  // Texto del pie de página (vacío = no se muestra).
  readonly creditos: string;
  readonly tituloCatalogo: string;
  readonly descripcionInicio: string;
  // Títulos de las secciones de destacados de la portada. Vacío = sin título.
  readonly tituloCarrusel: string;
  readonly tituloDestacados: string;
  // Textos legales en HTML plano (vacío = la página no se muestra).
  readonly legal: Legal;
  readonly hero: Hero;
  readonly carrusel: readonly Diapositiva[];
  // Clave de TEMAS en temas.ts.
  readonly tema: string;
};

export type Legal = {
  readonly terminos: string;
  readonly privacidad: string;
};

export const MAX_DIAPOSITIVAS = 10;

export const CONFIGURACION_BASE: Configuracion = {
  moneda: "COP",
  locale: "es-CO",
  resenasActivas: false,
  negocio: { nombre: "Mi tienda", ciudad: "", correo: "", telefono: "", redes: [] },
  titulo: "Mi tienda",
  logo: null,
  cssAdicional: "",
  creditos: "",
  tituloCatalogo: "Catálogo",
  descripcionInicio: "",
  tituloCarrusel: "Destacados",
  tituloDestacados: "Productos destacados",
  legal: { terminos: "", privacidad: "" },
  hero: {
    imagen: null,
    texto: "",
    fuente: "sans",
    tamano: { valor: 40, unidad: "px" },
    alturaEscritorio: 480,
    alturaMovil: 320,
    enlace: "",
  },
  carrusel: [],
  tema: "base",
};

const MODO_PRUEBA = import.meta.env.PUBLIC_MODO_PRUEBA === "true";
const CLAVE_PRUEBA = "configuracion-prueba";
const BUCKET_SITIO = "sitio";
const TIPOS_IMAGEN: Readonly<Record<string, string>> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/svg+xml": "svg",
};
const TIPOS_RASTER = ["image/jpeg", "image/png", "image/webp"];

function leerPrueba(): Configuracion {
  // En el servidor no hay localStorage: se usa la configuración base.
  if (typeof localStorage === "undefined") return CONFIGURACION_BASE;

  const guardado = localStorage.getItem(CLAVE_PRUEBA);
  return guardado ? { ...CONFIGURACION_BASE, ...JSON.parse(guardado) } : CONFIGURACION_BASE;
}

// Ruta interna (/carrito) o URL https://, de hasta 300 caracteres.
export function esEnlaceValido(enlace: string): boolean {
  return enlace.length <= 300 && /^(https:\/\/[^\s]+|\/[^\s]*)$/.test(enlace);
}

function validar(config: Configuracion): void {
  if (!/^[A-Z]{3}$/.test(config.moneda))
    throw new Error("La moneda debe ser un código ISO de 3 letras.");
  if (!/^[a-z]{2}(-[A-Z]{2})?$/.test(config.locale))
    throw new Error("El idioma debe tener formato es o es-CO.");
  if (!config.negocio.nombre.trim()) throw new Error("El nombre del negocio es obligatorio.");
  if (!config.titulo.trim() || config.titulo.length > 60) {
    throw new Error("El título de la tienda debe tener entre 1 y 60 caracteres.");
  }
  if (config.cssAdicional.length > 20000)
    throw new Error("El CSS adicional supera 20000 caracteres.");
  if (config.creditos.length > 120) throw new Error("El texto del pie supera 120 caracteres.");
  if (!config.tituloCatalogo.trim() || config.tituloCatalogo.length > 60) {
    throw new Error("El título del catálogo debe tener entre 1 y 60 caracteres.");
  }
  if (config.descripcionInicio.length > 160)
    throw new Error("La descripción de inicio supera 160 caracteres.");
  if (config.tituloCarrusel.length > 60 || config.tituloDestacados.length > 60) {
    throw new Error("Los títulos de destacados no pueden superar 60 caracteres.");
  }
  if (config.legal.terminos.length > 50000 || config.legal.privacidad.length > 50000) {
    throw new Error("Los textos legales no pueden superar 50000 caracteres.");
  }
  config.negocio.redes.forEach((red) => {
    if (!/^https?:\/\/[^\s/]+/.test(red))
      throw new Error(`La red social debe ser una URL completa: ${red}`);
  });
  if (config.hero.texto.length > 120) throw new Error("El texto del hero supera 120 caracteres.");
  if (!FUENTES_HERO.some((fuente) => fuente.clave === config.hero.fuente)) {
    throw new Error("La fuente del hero no es válida.");
  }
  const { valor, unidad } = config.hero.tamano;
  const limites = unidad === "px" ? [10, 200] : [0.5, 12];
  if (!Number.isFinite(valor) || valor < limites[0]! || valor > limites[1]!) {
    throw new Error(
      `El tamaño del texto debe estar entre ${limites[0]} y ${limites[1]} ${unidad}.`,
    );
  }
  if (
    !Number.isInteger(config.hero.alturaEscritorio) ||
    config.hero.alturaEscritorio < 200 ||
    config.hero.alturaEscritorio > 900
  ) {
    throw new Error("La altura del hero en escritorio debe estar entre 200 y 900 px.");
  }
  if (config.hero.enlace && !esEnlaceValido(config.hero.enlace)) {
    throw new Error("El enlace del hero debe ser una ruta que empiece por / o una URL https://.");
  }
  if (
    !Number.isInteger(config.hero.alturaMovil) ||
    config.hero.alturaMovil < 160 ||
    config.hero.alturaMovil > 700
  ) {
    throw new Error("La altura del hero en móvil debe estar entre 160 y 700 px.");
  }
  if (!CLAVES_TEMA.includes(config.tema)) throw new Error("El tema seleccionado no existe.");
  if (config.carrusel.length > MAX_DIAPOSITIVAS) {
    throw new Error(`El carrusel admite máximo ${MAX_DIAPOSITIVAS} imágenes.`);
  }
  if (config.carrusel.some((diapositiva) => diapositiva.texto.length > 120)) {
    throw new Error("El texto de cada imagen del carrusel supera 120 caracteres.");
  }
  if (
    config.carrusel.some((diapositiva) => diapositiva.enlace && !esEnlaceValido(diapositiva.enlace))
  ) {
    throw new Error(
      "El enlace de cada imagen debe ser una ruta que empiece por / o una URL https://.",
    );
  }
  if (
    config.carrusel.some((diapositiva) => !diapositiva.alt.trim() || diapositiva.alt.length > 150)
  ) {
    throw new Error(
      "Cada imagen del carrusel necesita un texto alternativo de 1 a 150 caracteres.",
    );
  }
}

// URL pública de un archivo del bucket 'sitio' (o la propia data URL en modo prueba).
export function urlArchivoSitio(ruta: string): string {
  if (ruta.startsWith("http") || ruta.startsWith("data:")) return ruta;
  return supabase.storage.from(BUCKET_SITIO).getPublicUrl(ruta).data.publicUrl;
}

function leerComoDataUrl(archivo: File): Promise<string> {
  return new Promise((resolver, rechazar) => {
    const lector = new FileReader();
    lector.onload = () => resolver(String(lector.result));
    lector.onerror = () => rechazar(lector.error);
    lector.readAsDataURL(archivo);
  });
}

// Sube una imagen al bucket 'sitio' con el prefijo indicado. Devuelve la ruta (o data URL en modo prueba).
async function subirArchivoSitio(archivo: File, prefijo: string, maxLado: number): Promise<string> {
  if (!TIPOS_IMAGEN[archivo.type]) throw new Error(`Formato no permitido: ${archivo.type}`);
  if (MODO_PRUEBA) return leerComoDataUrl(archivo);

  const esSvg = archivo.type === "image/svg+xml";
  const optimizado = await optimizarImagen(archivo, maxLado);
  const ruta = `${prefijo}-${crypto.randomUUID()}.${esSvg ? "svg" : "webp"}`;
  const { error } = await supabase.storage.from(BUCKET_SITIO).upload(ruta, optimizado, {
    contentType: esSvg ? "image/svg+xml" : "image/webp",
  });

  if (error) throw new Error(`No se pudo subir la imagen: ${error.message}`);
  return ruta;
}

export const subirLogo = (archivo: File): Promise<string> =>
  subirArchivoSitio(archivo, "logo", 512);

export const subirImagenHero = (archivo: File): Promise<string> => {
  if (!TIPOS_RASTER.includes(archivo.type))
    throw new Error("La imagen de fondo debe ser JPG, PNG o WebP.");
  return subirArchivoSitio(archivo, "hero", 1920);
};

export const subirDiapositiva = (archivo: File): Promise<string> => {
  if (!TIPOS_RASTER.includes(archivo.type))
    throw new Error("Las imágenes del carrusel deben ser JPG, PNG o WebP.");
  return subirArchivoSitio(archivo, "carrusel", 1600);
};

export async function eliminarArchivoSitio(ruta: string): Promise<void> {
  if (MODO_PRUEBA || ruta.startsWith("data:")) return;

  const { error } = await supabase.storage.from(BUCKET_SITIO).remove([ruta]);
  if (error) throw new Error(`No se pudo eliminar un archivo anterior: ${error.message}`);
}

const esTamanoGuardado = (valor: unknown): valor is Hero["tamano"] => {
  const { valor: numero, unidad } = (valor ?? {}) as Partial<Record<"valor" | "unidad", unknown>>;
  return typeof numero === "number" && (unidad === "px" || unidad === "em");
};
const numeroGuardado = (valor: unknown, base: number): number =>
  typeof valor === "number" ? valor : base;

async function cargarConfiguracion(): Promise<Configuracion> {
  if (MODO_PRUEBA) return leerPrueba();

  const tiendaId = await obtenerIdTiendaPrincipal();
  const { data, error } = await supabase
    .from("configuracion")
    .select("clave, valor")
    .eq("tienda_id", tiendaId)
    .returns<{ clave: string; valor: unknown }[]>();

  if (error) throw new Error(`No se pudo cargar la configuración: ${error.message}`);

  const valores = new Map(data.map((fila) => [fila.clave, fila.valor]));
  const texto = (clave: string, base: string): string => {
    const valor = valores.get(clave);
    return typeof valor === "string" ? valor : base;
  };
  const negocio = (valores.get("negocio") ?? {}) as Partial<Negocio>;
  const logo = valores.get("logo");
  const hero = (valores.get("hero") ?? {}) as Partial<Record<keyof Hero, unknown>>;
  const carrusel = valores.get("carrusel");

  return {
    moneda: texto("moneda", CONFIGURACION_BASE.moneda),
    locale: texto("locale", CONFIGURACION_BASE.locale),
    resenasActivas: valores.get("resenas_activas") === true,
    negocio: {
      nombre: negocio.nombre ?? CONFIGURACION_BASE.negocio.nombre,
      ciudad: negocio.ciudad ?? "",
      correo: negocio.correo ?? "",
      telefono: negocio.telefono ?? "",
      redes: negocio.redes ?? [],
    },
    titulo: texto("titulo", CONFIGURACION_BASE.titulo),
    logo: typeof logo === "string" && logo !== "" ? logo : null,
    cssAdicional: texto("css_adicional", CONFIGURACION_BASE.cssAdicional),
    creditos: texto("creditos", CONFIGURACION_BASE.creditos),
    tituloCatalogo: texto("titulo_catalogo", CONFIGURACION_BASE.tituloCatalogo),
    descripcionInicio: texto("descripcion_inicio", CONFIGURACION_BASE.descripcionInicio),
    tituloCarrusel: texto("titulo_carrusel", CONFIGURACION_BASE.tituloCarrusel),
    tituloDestacados: texto("titulo_destacados", CONFIGURACION_BASE.tituloDestacados),
    legal: {
      terminos: (valores.get("legal") as Partial<Legal> | undefined)?.terminos ?? "",
      privacidad: (valores.get("legal") as Partial<Legal> | undefined)?.privacidad ?? "",
    },
    hero: {
      imagen: typeof hero.imagen === "string" ? hero.imagen : null,
      texto: typeof hero.texto === "string" ? hero.texto : "",
      fuente: FUENTES_HERO.some((fuente) => fuente.clave === hero.fuente)
        ? (hero.fuente as string)
        : CONFIGURACION_BASE.hero.fuente,
      // Versiones anteriores guardaban el tamaño como texto ('mediano'); en ese caso se usa el valor base.
      tamano: esTamanoGuardado(hero.tamano) ? hero.tamano : CONFIGURACION_BASE.hero.tamano,
      alturaEscritorio: numeroGuardado(
        hero.alturaEscritorio,
        CONFIGURACION_BASE.hero.alturaEscritorio,
      ),
      alturaMovil: numeroGuardado(hero.alturaMovil, CONFIGURACION_BASE.hero.alturaMovil),
      enlace: typeof hero.enlace === "string" ? hero.enlace : "",
    },
    carrusel: Array.isArray(carrusel)
      ? (carrusel as Partial<Diapositiva>[]).map((diapositiva) => ({
          ruta: diapositiva.ruta ?? "",
          alt: diapositiva.alt ?? "",
          enlace: diapositiva.enlace ?? "",
          texto: diapositiva.texto ?? "",
        }))
      : [],
    tema: CLAVES_TEMA.includes(texto("tema", CONFIGURACION_BASE.tema))
      ? texto("tema", CONFIGURACION_BASE.tema)
      : CONFIGURACION_BASE.tema,
  };
}

// Se consulta en cada página pública: se guarda 15 s en el servidor.
const memoria = memoriaTemporal(cargarConfiguracion, 15_000);

export function obtenerConfiguracion(): Promise<Configuracion> {
  return memoria.obtener();
}

export async function guardarConfiguracion(config: Configuracion): Promise<void> {
  validar(config);

  if (MODO_PRUEBA) {
    localStorage.setItem(CLAVE_PRUEBA, JSON.stringify(config));
    return;
  }

  const { error } = await supabase.from("configuracion").upsert([
    { clave: "moneda", valor: config.moneda },
    { clave: "locale", valor: config.locale },
    { clave: "resenas_activas", valor: config.resenasActivas },
    { clave: "negocio", valor: config.negocio },
    { clave: "titulo", valor: config.titulo },
    // La columna 'valor' no admite null: sin logo se guarda cadena vacía.
    { clave: "logo", valor: config.logo ?? "" },
    { clave: "css_adicional", valor: config.cssAdicional },
    { clave: "creditos", valor: config.creditos },
    { clave: "titulo_catalogo", valor: config.tituloCatalogo },
    { clave: "descripcion_inicio", valor: config.descripcionInicio },
    { clave: "titulo_carrusel", valor: config.tituloCarrusel },
    { clave: "titulo_destacados", valor: config.tituloDestacados },
    { clave: "legal", valor: config.legal },
    { clave: "hero", valor: config.hero },
    { clave: "carrusel", valor: config.carrusel },
    { clave: "tema", valor: config.tema },
  ]);

  if (error) throw new Error(`No se pudo guardar la configuración: ${error.message}`);
}

// Lee la configuración que el servidor incrusta en la página (ver Base.astro).
export function leerConfiguracionEnPagina(): Configuracion {
  if (MODO_PRUEBA) return leerPrueba();

  const elemento = requerir(document.getElementById("configuracion"), "configuracion");
  return JSON.parse(elemento.textContent ?? "");
}
