import { useEffect, useState } from "react";
import labels from "../../../labels.json";
import { agregarAlCarrito } from "../../../lib/carrito";
import { formatearPrecio, type Regional } from "../../../lib/formato";
import type { Producto } from "../../../lib/productos";
import Galeria from "./Galeria";

type Props = {
  readonly producto: Pick<
    Producto,
    "id" | "nombre" | "descripcion" | "precio" | "imagenes" | "imagenesAlt" | "stock" | "variantes"
  >;
  readonly agotado: boolean;
  readonly regional: Regional;
  readonly whatsapp: string | null;
};

const MAXIMO_CANTIDAD = 10;

export default function FichaProducto({ producto, agotado, regional, whatsapp }: Props) {
  // Solo se ofrecen variantes con existencias (stock distinto de 0).
  const variantesDisponibles = producto.variantes.filter((variante) => variante.stock !== 0);
  const [variante, setVariante] = useState(variantesDisponibles[0]?.nombre ?? "");
  const [cantidadElegida, setCantidadElegida] = useState(1);
  const [agregado, setAgregado] = useState(false);

  // El máximo es el stock de la variante elegida (o del producto); nunca más de 10.
  const stock =
    variantesDisponibles.length > 0
      ? (variantesDisponibles.find((item) => item.nombre === variante)?.stock ?? null)
      : producto.stock;
  const maximo = Math.max(Math.min(MAXIMO_CANTIDAD, stock ?? MAXIMO_CANTIDAD), 1);
  const cantidad = Math.min(Math.max(cantidadElegida, 1), maximo);

  useEffect(() => {
    if (!agregado) return;
    const temporizador = setTimeout(() => setAgregado(false), 1500);
    return () => clearTimeout(temporizador);
  }, [agregado]);

  function agregar(): void {
    if (agotado) return;
    agregarAlCarrito(producto.id, cantidad, variante);
    setAgregado(true);
  }

  return (
    <div className="producto-isla">
      <Galeria
        imagenes={producto.imagenes}
        imagenesAlt={producto.imagenesAlt}
        nombre={producto.nombre}
      />

      <section className="detalle">
        <h1>{producto.nombre}</h1>
        <p>{producto.descripcion}</p>
        <p>
          {labels.producto.precioUnitario}: {formatearPrecio(producto.precio, regional)}
        </p>
        <p className="disponibilidad">
          {agotado ? labels.producto.agotado : labels.producto.enExistencia}
        </p>
        {stock !== null && !agotado && (
          <p>{labels.producto.quedan.replace("{n}", String(stock))}</p>
        )}

        {variantesDisponibles.length > 0 && (
          <label className="campo">
            {labels.producto.variante}
            <select value={variante} onChange={(evento) => setVariante(evento.currentTarget.value)}>
              {variantesDisponibles.map((item) => (
                <option key={item.nombre} value={item.nombre}>
                  {item.nombre}
                </option>
              ))}
            </select>
          </label>
        )}

        <div className="campo">
          <span id="etiqueta-cantidad">{labels.producto.cantidad}</span>
          <div className="cantidad" role="group" aria-labelledby="etiqueta-cantidad">
            <button
              type="button"
              className="cantidad-control"
              aria-label={labels.producto.menos}
              disabled={cantidad <= 1}
              onClick={() => setCantidadElegida(cantidad - 1)}
            >
              −
            </button>
            <output className="cantidad-valor" aria-live="polite">
              {cantidad}
            </output>
            <button
              type="button"
              className="cantidad-control"
              aria-label={labels.producto.mas}
              disabled={cantidad >= maximo}
              onClick={() => setCantidadElegida(cantidad + 1)}
            >
              +
            </button>
          </div>
        </div>

        <p className="total">
          {labels.producto.total}{" "}
          <span>{formatearPrecio(producto.precio * cantidad, regional)}</span>
        </p>

        <div className="agregar-contenedor">
          <button type="button" className="btn btn-primario" disabled={agotado} onClick={agregar}>
            {agotado
              ? labels.producto.agotado
              : agregado
                ? labels.producto.agregado
                : labels.producto.agregar}
          </button>
          {whatsapp && (
            <a className="btn" href={whatsapp} target="_blank" rel="noopener noreferrer">
              {labels.producto.preguntarWhatsapp}
            </a>
          )}
        </div>
      </section>
    </div>
  );
}
