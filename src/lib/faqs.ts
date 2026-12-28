import { supabase } from "./supabase";

export type Faq = { readonly pregunta: string; readonly respuesta: string };

export const MAX_FAQS = 20;

const MODO_PRUEBA = import.meta.env.PUBLIC_MODO_PRUEBA === "true";
const CLAVE_PRUEBA = "faqs-prueba";

const FAQS_PRUEBA: readonly Faq[] = [
  { pregunta: "¿Cuánto tarda el envío?", respuesta: "Entre 3 y 7 días hábiles según la ciudad." },
  {
    pregunta: "¿Puedo devolver un producto?",
    respuesta: "Sí, dentro de los 10 días posteriores a la entrega.",
  },
];

function leerPrueba(): Faq[] {
  // En el servidor no hay localStorage: se usan las preguntas base.
  if (typeof localStorage === "undefined") return [...FAQS_PRUEBA];

  const guardado = localStorage.getItem(CLAVE_PRUEBA);
  return guardado ? JSON.parse(guardado) : [...FAQS_PRUEBA];
}

export async function obtenerFaqs(): Promise<Faq[]> {
  if (MODO_PRUEBA) return leerPrueba();

  const { data, error } = await supabase
    .from("faqs")
    .select("pregunta, respuesta, posicion")
    .order("posicion")
    .returns<{ pregunta: string; respuesta: string; posicion: number }[]>();

  if (error) throw new Error(`No se pudieron cargar las preguntas frecuentes: ${error.message}`);
  return data.map(({ pregunta, respuesta }) => ({ pregunta, respuesta }));
}

// Reemplaza todas las preguntas del sitio por la lista recibida.
export async function guardarFaqs(faqs: readonly Faq[]): Promise<void> {
  if (faqs.length > MAX_FAQS) throw new Error(`Máximo ${MAX_FAQS} preguntas frecuentes.`);
  if (faqs.some((faq) => !faq.pregunta.trim() || !faq.respuesta.trim())) {
    throw new Error("Cada pregunta frecuente necesita pregunta y respuesta.");
  }

  if (MODO_PRUEBA) {
    localStorage.setItem(CLAVE_PRUEBA, JSON.stringify(faqs));
    return;
  }

  const { error: errorBorrado } = await supabase.from("faqs").delete().gt("id", 0);
  if (errorBorrado)
    throw new Error(`No se pudieron actualizar las preguntas: ${errorBorrado.message}`);

  if (faqs.length === 0) return;

  const { error } = await supabase
    .from("faqs")
    .insert(
      faqs.map((faq, posicion) => ({ pregunta: faq.pregunta, respuesta: faq.respuesta, posicion })),
    );
  if (error) throw new Error(`No se pudieron guardar las preguntas: ${error.message}`);
}
