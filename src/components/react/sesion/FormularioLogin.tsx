import { useState, type FormEvent } from "react";
import labels from "../../../labels.json";
import { iniciarSesion } from "../../../lib/sesion";

export default function FormularioLogin() {
  const [error, setError] = useState(false);

  async function enviar(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();
    const datos = new FormData(evento.currentTarget);
    setError(false);
    try {
      await iniciarSesion(String(datos.get("correo")), String(datos.get("contrasena")));
      window.location.href = "/cuenta";
    } catch (fallo) {
      console.error(fallo);
      setError(true);
    }
  }

  return (
    <form className="formulario" onSubmit={(evento) => void enviar(evento)}>
      <label className="campo">
        {labels.login.correo}
        <input name="correo" type="email" required autoComplete="email" />
      </label>
      <label className="campo">
        {labels.login.contrasena}
        <input name="contrasena" type="password" required autoComplete="current-password" />
      </label>
      <button className="btn btn-primario" type="submit">
        {labels.login.enviar}
      </button>
      <p role="status" hidden={!error}>
        {labels.login.error}
      </p>
      <a className="enlace" href="/recuperar">
        {labels.login.olvide}
      </a>
    </form>
  );
}
