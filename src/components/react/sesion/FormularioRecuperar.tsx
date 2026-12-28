import { useState, type FormEvent } from "react";
import labels from "../../../labels.json";
import { solicitarRecuperacion } from "../../../lib/sesion";

export default function FormularioRecuperar() {
  const [mensaje, setMensaje] = useState("");

  async function enviar(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const correo = String(new FormData(formulario).get("correo"));
    const redireccion = new URL("/recuperar/nueva", window.location.origin).toString();

    try {
      await solicitarRecuperacion(correo, redireccion);
      // Mismo mensaje exista o no el correo: no revela qué cuentas hay.
      setMensaje(labels.recuperar.enviado);
      formulario.reset();
    } catch (fallo) {
      console.error(fallo);
      setMensaje(labels.recuperar.error);
    }
  }

  return (
    <form className="formulario" onSubmit={(evento) => void enviar(evento)}>
      <label className="campo">
        {labels.login.correo}
        <input name="correo" type="email" required autoComplete="email" />
      </label>
      <button className="btn btn-primario" type="submit">
        {labels.recuperar.enviar}
      </button>
      <p role="status" hidden={mensaje === ""}>
        {mensaje}
      </p>
    </form>
  );
}
