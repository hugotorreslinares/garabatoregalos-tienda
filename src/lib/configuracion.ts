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
};

export const CONFIGURACION_BASE: Configuracion = {
  moneda: 'COP',
  locale: 'es-CO',
  resenasActivas: false,
  negocio: { nombre: 'Garabato Regalos', ciudad: '', correo: '', telefono: '', redes: [] },
};

const MODO_PRUEBA = import.meta.env.PUBLIC_MODO_PRUEBA === 'true';
const CLAVE_PRUEBA = 'configuracion-prueba';

function leerPrueba(): Configuracion {
  // En el servidor no hay localStorage: se usa la configuración base.
  if (typeof localStorage === 'undefined') return CONFIGURACION_BASE;

  const guardado = localStorage.getItem(CLAVE_PRUEBA);
  return guardado ? JSON.parse(guardado) : CONFIGURACION_BASE;
}

function validar(config: Configuracion): void {
  if (!/^[A-Z]{3}$/.test(config.moneda)) throw new Error('La moneda debe ser un código ISO de 3 letras.');
  if (!/^[a-z]{2}(-[A-Z]{2})?$/.test(config.locale)) throw new Error('El idioma debe tener formato es o es-CO.');
  if (!config.negocio.nombre.trim()) throw new Error('El nombre del negocio es obligatorio.');
  config.negocio.redes.forEach((red) => {
    if (!/^https?:\/\/[^\s/]+/.test(red)) throw new Error(`La red social debe ser una URL completa: ${red}`);
  });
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
  ]);

  if (error) throw new Error(`No se pudo guardar la configuración: ${error.message}`);
}

// Lee la configuración que el servidor incrusta en la página (ver Base.astro).
export function leerConfiguracionEnPagina(): Configuracion {
  if (MODO_PRUEBA) return leerPrueba();

  const elemento = requerir(document.getElementById('configuracion'), 'configuracion');
  return JSON.parse(elemento.textContent ?? '');
}
