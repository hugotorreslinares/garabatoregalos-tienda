import { useEffect, useState, type FormEvent } from "react";
import labels from "../../../labels.json";
import { cambiarClave, tieneSesionDeRecuperacion } from "../../../lib/sesion";

type Estado = "cargando" | "valido" | "invalido";

export default function FormularioNuevaClave() {
  const [estado, setEstado] = useState<Estado>("cargando");
  const [mensaje, setMensaje] = useState("");

  // Solo válido con la sesión temporal que deja el enlace del correo.
  useEffect(() => {
    let vigente = true;
    tieneSesionDeRecuperacion()
      .then((valido) => {
        if (vigente) setEstado(valido ? "valido" : "invalido");
      })
      .catch((fallo: unknown) => {
        console.error(fallo);
        if (vigente) setEstado("invalido");
      });
    return () => {
      vigente = false;
    };
  }, []);

  async function guardar(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();
    const datos = new FormData(evento.currentTarget);
    const clave = String(datos.get("clave"));

    if (clave !== String(datos.get("repetir"))) {
      setMensaje(labels.recuperar.noCoinciden);
      return;
    }

    try {
      await cambiarClave(clave);
      window.location.href = "/cuenta";
    } catch (fallo) {
      console.error(fallo);
      setMensaje(labels.recuperar.errorGuardar);
    }
  }

  return (
    <>
      <p role="alert" hidden={estado !== "invalido"}>
        {labels.recuperar.invalido}{" "}
        <a className="enlace" href="/recuperar">
          {labels.recuperar.solicitarOtro}
        </a>
      </p>
      <form
        className="formulario"
        hidden={estado !== "valido"}
        onSubmit={(evento) => void guardar(evento)}
      >
        <label className="campo">
          {labels.recuperar.clave}
          <input name="clave" type="password" required minLength={8} autoComplete="new-password" />
        </label>
        <label className="campo">
          {labels.recuperar.repetir}
          <input
            name="repetir"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
          />
        </label>
        <button className="btn btn-primario" type="submit">
          {labels.recuperar.guardar}
        </button>
        <p role="status" hidden={mensaje === ""}>
          {mensaje}
        </p>
      </form>
    </>
  );
}
