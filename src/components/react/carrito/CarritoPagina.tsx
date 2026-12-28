import { useEffect, useMemo, useRef, useState } from "react";
import labels from "../../../labels.json";
import {
  actualizarCantidad,
  eliminarDelCarrito,
  leerCarrito,
  type ItemCarrito,
} from "../../../lib/carrito";
import type { TarjetaCatalogo } from "../../../lib/catalogo";
import { formatearPrecio, type Regional } from "../../../lib/formato";
import { hayPistaDeSesion } from "../../../lib/pista-sesion";
import { stockDeLinea, type ProductoCarrito } from "../../../lib/stock-linea";
import type { Usuario } from "../../../lib/sesion";
import LineaCarrito, { type Fila } from "./LineaCarrito";

type Props = {
  readonly destacados: readonly TarjetaCatalogo[];
  readonly regional: Regional;
};

// Datos públicos de los productos del carrito, servidos por la API (sin Supabase en el navegador).
async function obtenerProductos(ids: readonly number[]): Promise<ProductoCarrito[]> {
  const respuesta = await fetch(`/api/productos?ids=${ids.join(",")}`);
  if (!respuesta.ok) throw new Error(labels.error);
  return (await respuesta.json()) as ProductoCarrito[];
}

// Los productos eliminados desde el admin no se muestran.
function construirFilas(
  items: readonly ItemCarrito[],
  productos: readonly ProductoCarrito[],
): Fila[] {
  return items.flatMap(({ id, cantidad, variante = "" }) => {
    const producto = productos.find((p) => p.id === id);
    if (!producto) return [];
    const stock = stockDeLinea(producto, variante);
    const maximo = Math.max(Math.min(10, stock ?? 10), cantidad);
    return [{ producto, cantidad, variante, maximo, stock, subtotal: producto.precio * cantidad }];
  });
}

function datosDelComprador(formulario: HTMLFormElement | null): Record<string, string> {
  if (!formulario || !formulario.reportValidity()) throw new Error(labels.pago.revisaDatos);
  return Object.fromEntries(new FormData(formulario)) as Record<string, string>;
}

export default function CarritoPagina({ destacados, regional }: Props) {
  const [version, setVersion] = useState(0);
  const [filas, setFilas] = useState<readonly Fila[] | null>(null);
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [error, setError] = useState(false);
  const [errorPago, setErrorPago] = useState("");
  const [pagando, setPagando] = useState(false);
  const formularioDatos = useRef<HTMLFormElement>(null);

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

  // Relee el carrito de localStorage cada vez que cambia (version).
  useEffect(() => {
    let vigente = true;
    const cargar = async (): Promise<void> => {
      const items = leerCarrito();
      const productos =
        items.length > 0 ? await obtenerProductos(items.map((item) => item.id)) : [];
      if (!vigente) return;
      setFilas(construirFilas(items, productos));
      setError(false);
    };
    cargar().catch((fallo: unknown) => {
      console.error(fallo);
      if (vigente) setError(true);
    });
    return () => {
      vigente = false;
    };
  }, [version]);

  const recargar = (): void => setVersion((actual) => actual + 1);
  const hayFilas = (filas?.length ?? 0) > 0;
  const total = useMemo(
    () => (filas ?? []).reduce((suma, fila) => suma + fila.subtotal, 0),
    [filas],
  );

  function cambiarCantidad(fila: Fila, cantidad: number): void {
    setError(false);
    actualizarCantidad(fila.producto.id, cantidad, fila.variante);
    recargar();
  }

  function eliminar(fila: Fila): void {
    setError(false);
    eliminarDelCarrito(fila.producto.id, fila.variante);
    recargar();
  }

  async function guardarEnFavoritos(fila: Fila): Promise<void> {
    if (!usuario) return;
    setError(false);
    try {
      const { agregarFavorito } = await import("../../../lib/cuenta");
      await agregarFavorito(usuario.uid, fila.producto.id, fila.variante);
      eliminarDelCarrito(fila.producto.id, fila.variante);
      recargar();
    } catch (fallo) {
      console.error(fallo);
      setError(true);
    }
  }

  // Sin sesión, la compra exige los datos del comprador; con sesión, el pedido va a la cuenta.
  async function pagar(): Promise<void> {
    setErrorPago("");
    setPagando(true);
    try {
      const cliente = usuario ? null : datosDelComprador(formularioDatos.current);
      const token = hayPistaDeSesion()
        ? await (await import("../../../lib/sesion")).obtenerTokenSesion()
        : null;
      const respuesta = await fetch("/api/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          items: (filas ?? []).map(({ producto, cantidad, variante }) => ({
            id: producto.id,
            cantidad,
            variante,
          })),
          cliente,
        }),
      });
      const datos = (await respuesta.json()) as { url?: string; error?: string };
      if (!respuesta.ok || !datos.url) throw new Error(datos.error ?? labels.pago.errorPago);
      window.location.href = datos.url;
    } catch (fallo) {
      setErrorPago(fallo instanceof Error ? fallo.message : labels.pago.errorPago);
      setPagando(false);
    }
  }

  if (filas === null) {
    return (
      <p role="alert" hidden={!error}>
        {labels.error}
      </p>
    );
  }

  return (
    <>
      <p role="alert" hidden={!error}>
        {labels.error}
      </p>

      <div className="carrito-grid">
        <section className="carrito-items" aria-label={labels.carrito.titulo}>
          <ul className="carrito-lista">
            {filas.map((fila) => (
              <LineaCarrito
                key={`${fila.producto.id}-${fila.variante}`}
                fila={fila}
                regional={regional}
                conSesion={usuario !== null}
                alCambiarCantidad={(cantidad) => cambiarCantidad(fila, cantidad)}
                alEliminar={() => eliminar(fila)}
                alGuardar={() => void guardarEnFavoritos(fila)}
              />
            ))}
          </ul>

          <div className="carrito-vacio" hidden={hayFilas}>
            <p>{labels.carrito.vacio}</p>
            <a className="btn" href="/">
              {labels.carrito.vacioAccion}
            </a>
            {destacados.length > 0 && (
              <section className="carrito-sugerencias" aria-labelledby="titulo-sugerencias">
                <h2 id="titulo-sugerencias" className="titulo-seccion">
                  {labels.carrito.sugerencias}
                </h2>
                <div className="rejilla">
                  {destacados.map((producto) => (
                    <a key={producto.slug} className="tarjeta" href={`/producto/${producto.slug}`}>
                      <img
                        src={producto.imagen}
                        alt={producto.alt}
                        width="800"
                        height="1000"
                        loading="lazy"
                        decoding="async"
                      />
                      <h3>{producto.nombre}</h3>
                      <p>{producto.precioTexto}</p>
                    </a>
                  ))}
                </div>
              </section>
            )}
          </div>
        </section>

        <aside className="carrito-resumen" hidden={!hayFilas} aria-label={labels.carrito.resumen}>
          <h2>{labels.carrito.resumen}</h2>
          <div className="carrito-total-fila">
            <span>{labels.carrito.subtotal}</span>
            <span>{formatearPrecio(total, regional)}</span>
          </div>
          <p className="carrito-nota">{labels.carrito.notaCorreo}</p>

          <form
            className="carrito-datos"
            hidden={usuario !== null || !hayFilas}
            ref={formularioDatos}
          >
            <h3>{labels.pago.datosCliente}</h3>
            <label className="campo">
              {labels.pago.nombre}
              <input name="nombre" autoComplete="name" required minLength={2} maxLength={80} />
            </label>
            <label className="campo">
              {labels.pago.correo}
              <input name="correo" type="email" autoComplete="email" required maxLength={120} />
            </label>
            <label className="campo">
              {labels.pago.telefono}
              <input name="telefono" type="tel" autoComplete="tel" required maxLength={20} />
            </label>
            <label className="campo">
              {labels.pago.direccion}
              <textarea
                name="direccion"
                rows={2}
                autoComplete="street-address"
                required
                minLength={5}
                maxLength={200}
              />
            </label>
          </form>

          <button
            type="button"
            className="btn btn-primario"
            hidden={!hayFilas}
            disabled={pagando}
            onClick={() => void pagar()}
          >
            {labels.pago.pagar}
          </button>
          <p role="alert" hidden={errorPago === ""}>
            {errorPago}
          </p>
          <a className="enlace carrito-seguir" href="/">
            {labels.carrito.seguirComprando}
          </a>
        </aside>
      </div>
    </>
  );
}
