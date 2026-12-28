import { useState, type FormEvent } from "react";
import { MAX_CARACTERES, MAX_MENSAJES, type MensajeChat } from "../../../lib/asistente-limites";

const MENSAJE_INICIAL: MensajeChat = {
  role: "assistant",
  content: "¡Hola! Pregúntame por productos, precios o envíos.",
};

// Lee la respuesta en streaming y la va añadiendo al último mensaje del asistente.
async function pedirRespuesta(
  historial: readonly MensajeChat[],
  alRecibirTexto: (texto: string) => void,
): Promise<void> {
  const respuesta = await fetch("/api/asistente", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mensajes: historial }),
  });
  if (!respuesta.ok || !respuesta.body) {
    const datos = (await respuesta.json().catch(() => null)) as { error?: string } | null;
    throw new Error(datos?.error ?? "No se pudo obtener respuesta.");
  }

  const lector = respuesta.body.pipeThrough(new TextDecoderStream()).getReader();
  for (;;) {
    const { done, value } = await lector.read();
    if (done) break;
    alRecibirTexto(value);
  }
}

export default function AsistenteChat() {
  const [abierto, setAbierto] = useState(false);
  const [mensajes, setMensajes] = useState<MensajeChat[]>([MENSAJE_INICIAL]);
  const [texto, setTexto] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const pregunta = texto.trim();
    if (!pregunta || ocupado) return;

    // El historial enviado excluye el saludo inicial y se recorta al límite del servidor.
    const nuevo: MensajeChat = { role: "user", content: pregunta };
    const historial = [...mensajes.filter((m) => m !== MENSAJE_INICIAL), nuevo].slice(
      -MAX_MENSAJES,
    );

    setTexto("");
    setError(null);
    setOcupado(true);
    setMensajes((previos) => [...previos, nuevo, { role: "assistant", content: "" }]);

    try {
      await pedirRespuesta(historial, (fragmento) =>
        setMensajes((previos) => {
          const copia = [...previos];
          const ultimo = copia[copia.length - 1];
          copia[copia.length - 1] = { role: "assistant", content: ultimo.content + fragmento };
          return copia;
        }),
      );
    } catch (fallo) {
      setError(fallo instanceof Error ? fallo.message : "Error inesperado.");
      setMensajes((previos) => previos.slice(0, -1));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="asistente">
      <button
        type="button"
        className="asistente-boton"
        aria-expanded={abierto}
        onClick={() => setAbierto(!abierto)}
      >
        {abierto ? "Cerrar" : "Preguntar"}
      </button>
      {abierto && (
        <section className="asistente-panel" aria-label="Asistente de la tienda">
          <ol className="asistente-mensajes" aria-live="polite">
            {mensajes.map((mensaje, indice) => (
              <li
                key={indice}
                className={`asistente-mensaje asistente-${mensaje.role === "user" ? "usuario" : "bot"}`}
              >
                {mensaje.content}
              </li>
            ))}
          </ol>
          {error && (
            <p className="asistente-error" role="alert">
              {error}
            </p>
          )}
          <form className="asistente-formulario" onSubmit={enviar}>
            <label className="sr-only" htmlFor="asistente-pregunta">
              Tu pregunta
            </label>
            <input
              id="asistente-pregunta"
              value={texto}
              maxLength={MAX_CARACTERES}
              onChange={(evento) => setTexto(evento.target.value)}
              placeholder="Escribe tu pregunta"
              disabled={ocupado}
            />
            <button type="submit" disabled={ocupado || !texto.trim()}>
              Enviar
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
