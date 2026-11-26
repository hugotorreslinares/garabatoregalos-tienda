import { optimizarImagen } from './imagenes';
import { requerir } from './requerir';
import { supabase } from './supabase';

export type Negocio = {
  readonly nombre: string;
  readonly ciudad: string;
  readonly correo: string;
  readonly telefono: string;
  readonly redes: readonly string[];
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
  // Textos legales en HTML plano (vacío = la página no se muestra).
  readonly legal: Legal;
};

export type Legal = {
  readonly terminos: string;
  readonly privacidad: string;
};

export const CONFIGURACION_BASE: Configuracion = {
  moneda: 'COP',
  locale: 'es-CO',
  resenasActivas: false,
  negocio: { nombre: 'Mi tienda', ciudad: '', correo: '', telefono: '', redes: [] },
  titulo: 'Mi tienda',
  logo: null,
  cssAdicional: '',
  creditos: '',
  tituloCatalogo: 'Catálogo',
  descripcionInicio: '',
  legal: { terminos: '', privacidad: '' },
};

const MODO_PRUEBA = import.meta.env.PUBLIC_MODO_PRUEBA === 'true';
const CLAVE_PRUEBA = 'configuracion-prueba';
const BUCKET_SITIO = 'sitio';
const MAX_LADO_LOGO = 512;
const TIPOS_LOGO: Readonly<Record<string, string>> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
};

function leerPrueba(): Configuracion {
  // En el servidor no hay localStorage: se usa la configuración base.
  if (typeof localStorage === 'undefined') return CONFIGURACION_BASE;

  const guardado = localStorage.getItem(CLAVE_PRUEBA);
  return guardado ? { ...CONFIGURACION_BASE, ...JSON.parse(guardado) } : CONFIGURACION_BASE;
}

function validar(config: Configuracion): void {
  if (!/^[A-Z]{3}$/.test(config.moneda)) throw new Error('La moneda debe ser un código ISO de 3 letras.');
  if (!/^[a-z]{2}(-[A-Z]{2})?$/.test(config.locale)) throw new Error('El idioma debe tener formato es o es-CO.');
  if (!config.negocio.nombre.trim()) throw new Error('El nombre del negocio es obligatorio.');
  if (!config.titulo.trim() || config.titulo.length > 60) {
    throw new Error('El título de la tienda debe tener entre 1 y 60 caracteres.');
  }
  if (config.cssAdicional.length > 20000) throw new Error('El CSS adicional supera 20000 caracteres.');
  if (config.creditos.length > 120) throw new Error('El texto del pie supera 120 caracteres.');
  if (!config.tituloCatalogo.trim() || config.tituloCatalogo.length > 60) {
    throw new Error('El título del catálogo debe tener entre 1 y 60 caracteres.');
  }
  if (config.descripcionInicio.length > 160) throw new Error('La descripción de inicio supera 160 caracteres.');
  if (config.legal.terminos.length > 50000 || config.legal.privacidad.length > 50000) {
    throw new Error('Los textos legales no pueden superar 50000 caracteres.');
  }
  config.negocio.redes.forEach((red) => {
    if (!/^https?:\/\/[^\s/]+/.test(red)) throw new Error(`La red social debe ser una URL completa: ${red}`);
  });
}

// URL pública de un archivo del bucket 'sitio' (o la propia data URL en modo prueba).
export function urlLogo(ruta: string): string {
  if (ruta.startsWith('http') || ruta.startsWith('data:')) return ruta;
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

// Devuelve la ruta (o data URL en modo prueba) que se guarda en la configuración.
export async function subirLogo(archivo: File): Promise<string> {
  const extension = TIPOS_LOGO[archivo.type];
  if (!extension) throw new Error(`Formato de logo no permitido: ${archivo.type}`);
  if (MODO_PRUEBA) return leerComoDataUrl(archivo);

  const optimizado = await optimizarImagen(archivo, MAX_LADO_LOGO);
  const ruta = `logo-${crypto.randomUUID()}.${archivo.type === 'image/svg+xml' ? 'svg' : 'webp'}`;
  const { error } = await supabase.storage
    .from(BUCKET_SITIO)
    .upload(ruta, optimizado, {
      contentType: archivo.type === 'image/svg+xml' ? 'image/svg+xml' : 'image/webp',
    });

  if (error) throw new Error(`No se pudo subir el logo: ${error.message}`);
  return ruta;
}

export async function eliminarLogo(ruta: string): Promise<void> {
  if (MODO_PRUEBA || ruta.startsWith('data:')) return;

  const { error } = await supabase.storage.from(BUCKET_SITIO).remove([ruta]);
  if (error) throw new Error(`No se pudo eliminar el logo anterior: ${error.message}`);
}

export async function obtenerConfiguracion(): Promise<Configuracion> {
  if (MODO_PRUEBA) return leerPrueba();

  const { data, error } = await supabase
    .from('configuracion')
    .select('clave, valor')
    .returns<{ clave: string; valor: unknown }[]>();

  if (error) throw new Error(`No se pudo cargar la configuración: ${error.message}`);

  const valores = new Map(data.map((fila) => [fila.clave, fila.valor]));
  const texto = (clave: string, base: string): string => {
    const valor = valores.get(clave);
    return typeof valor === 'string' ? valor : base;
  };
  const negocio = (valores.get('negocio') ?? {}) as Partial<Negocio>;
  const logo = valores.get('logo');

  return {
    moneda: texto('moneda', CONFIGURACION_BASE.moneda),
    locale: texto('locale', CONFIGURACION_BASE.locale),
    resenasActivas: valores.get('resenas_activas') === true,
    negocio: {
      nombre: negocio.nombre ?? CONFIGURACION_BASE.negocio.nombre,
      ciudad: negocio.ciudad ?? '',
      correo: negocio.correo ?? '',
      telefono: negocio.telefono ?? '',
      redes: negocio.redes ?? [],
    },
    titulo: texto('titulo', CONFIGURACION_BASE.titulo),
    logo: typeof logo === 'string' ? logo : null,
    cssAdicional: texto('css_adicional', CONFIGURACION_BASE.cssAdicional),
    creditos: texto('creditos', CONFIGURACION_BASE.creditos),
    tituloCatalogo: texto('titulo_catalogo', CONFIGURACION_BASE.tituloCatalogo),
    descripcionInicio: texto('descripcion_inicio', CONFIGURACION_BASE.descripcionInicio),
    legal: {
      terminos: (valores.get('legal') as Partial<Legal> | undefined)?.terminos ?? '',
      privacidad: (valores.get('legal') as Partial<Legal> | undefined)?.privacidad ?? '',
    },
  };
}

export async function guardarConfiguracion(config: Configuracion): Promise<void> {
  validar(config);

  if (MODO_PRUEBA) {
    localStorage.setItem(CLAVE_PRUEBA, JSON.stringify(config));
    return;
  }

  const { error } = await supabase.from('configuracion').upsert([
    { clave: 'moneda', valor: config.moneda },
    { clave: 'locale', valor: config.locale },
    { clave: 'resenas_activas', valor: config.resenasActivas },
    { clave: 'negocio', valor: config.negocio },
    { clave: 'titulo', valor: config.titulo },
    { clave: 'logo', valor: config.logo },
    { clave: 'css_adicional', valor: config.cssAdicional },
    { clave: 'creditos', valor: config.creditos },
    { clave: 'titulo_catalogo', valor: config.tituloCatalogo },
    { clave: 'descripcion_inicio', valor: config.descripcionInicio },
    { clave: 'legal', valor: config.legal },
  ]);

  if (error) throw new Error(`No se pudo guardar la configuración: ${error.message}`);
}

// Lee la configuración que el servidor incrusta en la página (ver Base.astro).
export function leerConfiguracionEnPagina(): Configuracion {
  if (MODO_PRUEBA) return leerPrueba();

  const elemento = requerir(document.getElementById('configuracion'), 'configuracion');
  return JSON.parse(elemento.textContent ?? '');
}
