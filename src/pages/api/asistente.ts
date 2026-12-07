import type { APIRoute } from 'astro';
import { createTextStreamResponse, streamText } from 'ai';
import { construirInstrucciones, validarMensajes } from '../../lib/asistente';
import { obtenerConfiguracion } from '../../lib/configuracion';
import { obtenerFaqs } from '../../lib/faqs';
import { obtenerProductos } from '../../lib/productos';

const MODELO = 'nvidia/nemotron-3.5-lightning-free';
const MAX_PETICIONES_POR_MINUTO = 20;
const VENTANA_MS = 60_000;

// ponytail: límite por IP en memoria de cada instancia; no es exacto entre instancias. Subir a Vercel WAF rate limit si hace falta precisión.
const contadores = new Map<string, { readonly inicio: number; readonly cuenta: number }>();

function dentroDelLimite(ip: string): boolean {
  const ahora = Date.now();
  const actual = contadores.get(ip);
  if (!actual || ahora - actual.inicio > VENTANA_MS) {
    contadores.set(ip, { inicio: ahora, cuenta: 1 });
    return true;
  }
  if (actual.cuenta >= MAX_PETICIONES_POR_MINUTO) return false;
  contadores.set(ip, { inicio: actual.inicio, cuenta: actual.cuenta + 1 });
  return true;
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
  if (!dentroDelLimite(clientAddress)) {
    return Response.json({ error: 'Demasiadas preguntas. Espera un minuto.' }, { status: 429 });
  }

  let cuerpo: unknown;
  try {
    cuerpo = await request.json();
  } catch {
    return Response.json({ error: 'Cuerpo JSON inválido.' }, { status: 400 });
  }

  const mensajes = validarMensajes((cuerpo as { mensajes?: unknown } | null)?.mensajes);
  if (!mensajes) {
    return Response.json({ error: 'Mensajes inválidos.' }, { status: 400 });
  }

  const [configuracion, productos, faqs] = await Promise.all([
    obtenerConfiguracion(),
    obtenerProductos(),
    obtenerFaqs(),
  ]);

  const resultado = streamText({
    model: MODELO,
    system: construirInstrucciones(configuracion, productos, faqs),
    messages: mensajes,
    // El modelo gratuito gasta parte del límite en razonamiento: con 400 no llegaba texto.
    maxOutputTokens: 2000,
    // streamText no lanza: sin esto, un fallo del modelo cierra la respuesta vacía sin dejar rastro.
    onError: ({ error }) => console.error('[asistente] fallo del modelo:', error),
    onFinish: ({ finishReason, text, usage }) => console.info('[asistente] fin', { finishReason, caracteres: text.length, usage }),
  });

  return createTextStreamResponse({ stream: resultado.textStream });
};
