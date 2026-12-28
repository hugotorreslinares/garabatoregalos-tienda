import { useEffect, useState } from "react";
import labels from "../../../labels.json";
import { agregarAlCarrito } from "../../../lib/carrito";
import { obtenerFavoritos, obtenerPedidos, quitarFavorito, type Pedido } from "../../../lib/cuenta";
import { formatearFecha, formatearPrecio, type Regional } from "../../../lib/formato";
import { obtenerProductosPorIds, type Producto } from "../../../lib/productos";
import { cerrarSesion, observarSesion, type Usuario } from "../../../lib/sesion";

type FilaFavorito = { readonly producto: Producto; readonly variante: string };
type DatosCuenta = {
  readonly pedidos: readonly Pedido[];
  readonly favoritos: readonly FilaFavorito[];
};

type Props = {
  readonly regional: Regional;
};

async function cargarDatos(uid: string): Promise<DatosCuenta> {
  const [pedidos, favoritos] = await Promise.all([obtenerPedidos(uid), obtenerFavoritos(uid)]);
  const ids = [...new Set(favoritos.map((favorito) => favorito.productoId))];
  const productos = ids.length > 0 ? await obtenerProductosPorIds(ids) : [];
  const filas = favoritos.flatMap(({ productoId, variante }) => {
    const producto = productos.find((item) => item.id === productoId);
    return producto ? [{ producto, variante }] : [];
  });
  return { pedidos, favoritos: filas };
}

export default function CuentaPagina({ regional }: Props) {
  // undefined = todavía no se sabe si hay sesión; así no se muestra ningún estado antes de tiempo.
  const [usuario, setUsuario] = useState<Usuario | null | undefined>(undefined);
  const [datos, setDatos] = useState<DatosCuenta | null>(null);
  const [version, setVersion] = useState(0);
  const [error, setError] = useState(false);
  // Llega desde Wompi con ?pedido=<referencia>; el webhook puede tardar en actualizar el estado.
  const [verificando] = useState(() => new URLSearchParams(window.location.search).has("pedido"));

  useEffect(() => observarSesion(setUsuario), []);

  useEffect(() => {
    if (!usuario) return;
    let vigente = true;
    cargarDatos(usuario.uid)
      .then((nuevos) => {
        if (!vigente) return;
        setDatos(nuevos);
        setError(false);
      })
      .catch((fallo: unknown) => {
        console.error(fallo);
        if (vigente) setError(true);
      });
    return () => {
      vigente = false;
    };
  }, [usuario, version]);

  async function quitar(fila: FilaFavorito): Promise<void> {
    if (!usuario) return;
    setError(false);
    try {
      await quitarFavorito(usuario.uid, fila.producto.id, fila.variante);
      setVersion((actual) => actual + 1);
    } catch (fallo) {
      console.error(fallo);
      setError(true);
    }
  }

  async function salir(): Promise<void> {
    setError(false);
    try {
      await cerrarSesion();
    } catch (fallo) {
      console.error(fallo);
      setError(true);
    }
  }

  if (usuario === undefined) return null;

  return (
    <>
      {usuario === null && (
        <p>
          {labels.cuenta.sinSesion}{" "}
          <a className="enlace" href="/login">
            {labels.nav.login}
          </a>
        </p>
      )}

      {usuario !== null && (
        <section>
          <div className="cabecera-cuenta">
            <p>{usuario.correo}</p>
            <button type="button" className="btn" onClick={() => void salir()}>
              {labels.cuenta.cerrarSesion}
            </button>
          </div>

          <h2>{labels.cuenta.pedidos}</h2>
          {verificando && <p>{labels.pago.verificando}</p>}
          {datos !== null && datos.pedidos.length === 0 && <p>{labels.cuenta.pedidosVacio}</p>}
          <ul className="lista">
            {datos?.pedidos.map((pedido) => (
              <li key={pedido.id} className="fila-cuenta">
                <p>
                  {labels.cuenta.pedido} #{pedido.id} ·{" "}
                  {formatearFecha(pedido.creadoEn, regional.locale)} ·{" "}
                  {formatearPrecio(pedido.total, regional)}
                </p>
                <p>{labels.pago.estados[pedido.estado]}</p>
                <p>{pedido.items.map((item) => `${item.nombre} × ${item.cantidad}`).join(", ")}</p>
              </li>
            ))}
          </ul>

          <h2>{labels.cuenta.favoritos}</h2>
          {datos !== null && datos.favoritos.length === 0 && <p>{labels.cuenta.favoritosVacio}</p>}
          <ul className="lista">
            {datos?.favoritos.map((fila) => (
              <li key={`${fila.producto.id}-${fila.variante}`} className="fila">
                <img
                  src={fila.producto.imagenes[0] ?? ""}
                  alt={fila.producto.imagenesAlt[0] ?? fila.producto.nombre}
                />
                <div>
                  <h3>{fila.producto.nombre}</h3>
                  {fila.variante !== "" && (
                    <p>
                      {labels.producto.variante}: {fila.variante}
                    </p>
                  )}
                  <p>{formatearPrecio(fila.producto.precio, regional)}</p>
                  <button
                    type="button"
                    className="enlace"
                    onClick={() => agregarAlCarrito(fila.producto.id, 1, fila.variante)}
                  >
                    {labels.cuenta.agregarAlCarrito}
                  </button>
                  <button type="button" className="enlace" onClick={() => void quitar(fila)}>
                    {labels.cuenta.quitar}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p role="alert" hidden={!error}>
        {labels.error}
      </p>
    </>
  );
}
