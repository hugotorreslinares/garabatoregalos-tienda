import { useEffect, useState } from "react";
import labels from "../../../labels.json";
import {
  EVENTO_CARRITO_AGREGADO,
  EVENTO_CARRITO_CAMBIO,
  cantidadTotalCarrito,
} from "../../../lib/carrito";
import { hayPistaDeSesion } from "../../../lib/pista-sesion";
import type { Usuario } from "../../../lib/sesion";

type Props = {
  readonly ruta: string;
};

const actual = (ruta: string, destino: string): "page" | undefined =>
  ruta === destino ? "page" : undefined;

export default function NavegacionCabecera({ ruta }: Props) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [cantidad, setCantidad] = useState(0);
  // Cambia con cada producto añadido: reinicia la animación del contador.
  const [pulsos, setPulsos] = useState(0);

  useEffect(() => {
    const actualizar = (): void => setCantidad(cantidadTotalCarrito());
    const alAgregar = (): void => setPulsos((anterior) => anterior + 1);
    actualizar();
    window.addEventListener(EVENTO_CARRITO_CAMBIO, actualizar);
    window.addEventListener(EVENTO_CARRITO_AGREGADO, alAgregar);
    return () => {
      window.removeEventListener(EVENTO_CARRITO_CAMBIO, actualizar);
      window.removeEventListener(EVENTO_CARRITO_AGREGADO, alAgregar);
    };
  }, []);

  // Supabase Auth pesa: solo se carga si hubo sesión en este navegador.
  useEffect(() => {
    if (!hayPistaDeSesion()) return;
    let activo = true;
    let cancelar: (() => void) | undefined;
    void import("../../../lib/sesion").then(({ observarSesion }) => {
      if (activo) cancelar = observarSesion(setUsuario);
    });
    return () => {
      activo = false;
      cancelar?.();
    };
  }, []);

  return (
    <>
      <a
        className="btn"
        href="/login"
        hidden={usuario !== null}
        aria-current={actual(ruta, "/login")}
      >
        {labels.nav.login}
      </a>
      <a
        className="btn"
        href="/cuenta"
        hidden={usuario === null}
        aria-current={actual(ruta, "/cuenta")}
      >
        {labels.nav.cuenta}
      </a>
      <a
        className="btn"
        href="/admin"
        hidden={usuario?.esAdmin !== true}
        aria-current={actual(ruta, "/admin")}
      >
        {labels.nav.admin}
      </a>
      <a className="btn" href="/carrito" aria-current={actual(ruta, "/carrito")}>
        {labels.nav.carrito}
        <span key={pulsos} className={pulsos > 0 ? "badge pulso" : "badge"} hidden={cantidad === 0}>
          {cantidad}
        </span>
      </a>
    </>
  );
}
