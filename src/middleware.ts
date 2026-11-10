import { defineMiddleware } from 'astro:middleware';
import { obtenerConfiguracion } from './lib/configuracion';

// Carga la configuración del sitio una vez por petición (ver Astro.locals.configuracion).
export const onRequest = defineMiddleware(async (context, next) => {
  context.locals.configuracion = await obtenerConfiguracion();
  return next();
});
