import labels from "../../../labels.json";
import type { ProductoCarrito } from "../../../lib/stock-linea";
import type { Regional } from "../../../lib/formato";
import { formatearPrecio } from "../../../lib/formato";

export type Fila = {
  readonly producto: ProductoCarrito;
  readonly cantidad: number;
  readonly variante: string;
  // Máximo de unidades que el selector ofrece: 10 o el stock de la línea, lo que sea menor.
  readonly maximo: number;
  readonly stock: number | null;
  readonly subtotal: number;
};

type Props = {
  readonly fila: Fila;
  readonly regional: Regional;
  readonly conSesion: boolean;
  readonly alCambiarCantidad: (cantidad: number) => void;
  readonly alEliminar: () => void;
  readonly alGuardar: () => void;
};

export default function LineaCarrito({
  fila,
  regional,
  conSesion,
  alCambiarCantidad,
  alEliminar,
  alGuardar,
}: Props) {
  const { producto, cantidad, variante, maximo, stock, subtotal } = fila;
  const opciones = Array.from({ length: maximo }, (_, indice) => indice + 1);

  return (
    <li className="carrito-item">
      <a href={`/producto/${producto.slug}`} className="carrito-miniatura">
        <img
          src={producto.imagenes[0] ?? ""}
          alt={producto.imagenesAlt[0] ?? producto.nombre}
          width="120"
          height="150"
          loading="lazy"
        />
      </a>
      <div className="carrito-info">
        <h2 className="carrito-nombre">
          <a href={`/producto/${producto.slug}`}>{producto.nombre}</a>
        </h2>
        {variante !== "" && (
          <p className="carrito-variante">
            {labels.producto.variante}: {variante}
          </p>
        )}
        <p className="carrito-precio-unitario">{formatearPrecio(producto.precio, regional)}</p>
        <div className="carrito-acciones">
          <label className="carrito-cantidad">
            {labels.carrito.cantidad}
            <select
              value={cantidad}
              onChange={(evento) => alCambiarCantidad(Number(evento.target.value))}
            >
              {opciones.map((opcion) => (
                <option key={opcion} value={opcion}>
                  {opcion}
                </option>
              ))}
            </select>
          </label>
          {stock !== null && stock < 10 && (
            <span className="carrito-stock">
              {labels.carrito.solo.replace("{n}", String(stock))}
            </span>
          )}
          {conSesion && (
            <button type="button" className="enlace" onClick={alGuardar}>
              {labels.carrito.guardar}
            </button>
          )}
          <button type="button" className="enlace" onClick={alEliminar}>
            {labels.carrito.eliminar}
          </button>
        </div>
      </div>
      <p className="carrito-subtotal">{formatearPrecio(subtotal, regional)}</p>
    </li>
  );
}
