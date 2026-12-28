import { useMemo, useState } from "react";
import labels from "../../labels.json";
import type { TarjetaCatalogo } from "../../lib/catalogo";

type Orden = "relevancia" | "precio-asc" | "precio-desc" | "nombre";

type Props = {
  readonly productos: readonly TarjetaCatalogo[];
};

function ordenar(productos: readonly TarjetaCatalogo[], orden: Orden): readonly TarjetaCatalogo[] {
  switch (orden) {
    case "precio-asc":
      return [...productos].sort((a, b) => a.precio - b.precio);
    case "precio-desc":
      return [...productos].sort((a, b) => b.precio - a.precio);
    case "nombre":
      return [...productos].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
    default:
      return productos;
  }
}

export default function CatalogoProductos({ productos }: Props) {
  const [buscar, setBuscar] = useState("");
  const [orden, setOrden] = useState<Orden>("relevancia");

  const visibles = useMemo(() => {
    const termino = buscar.trim().toLowerCase();
    return ordenar(productos, orden).filter((producto) =>
      producto.nombre.toLowerCase().includes(termino),
    );
  }, [productos, buscar, orden]);

  const conteo =
    visibles.length === 0
      ? labels.catalogo.sinResultados
      : visibles.length === 1
        ? labels.catalogo.conteoUno
        : labels.catalogo.conteo.replace("{n}", String(visibles.length));

  return (
    <div className="catalogo-isla">
      <form
        className="controles-catalogo"
        role="search"
        onSubmit={(evento) => evento.preventDefault()}
      >
        <label className="campo">
          {labels.catalogo.buscar}
          <input
            type="search"
            name="buscar"
            autoComplete="off"
            value={buscar}
            onChange={(evento) => setBuscar(evento.target.value)}
          />
        </label>
        <label className="campo">
          {labels.catalogo.ordenar}
          <select
            name="orden"
            value={orden}
            onChange={(evento) => setOrden(evento.target.value as Orden)}
          >
            <option value="relevancia">{labels.catalogo.relevancia}</option>
            <option value="precio-asc">{labels.catalogo.precioAsc}</option>
            <option value="precio-desc">{labels.catalogo.precioDesc}</option>
            <option value="nombre">{labels.catalogo.nombre}</option>
          </select>
        </label>
        <p className="conteo" role="status">
          {conteo}
        </p>
      </form>

      {visibles.map((producto, indice) => (
        <a key={producto.slug} className="tarjeta" href={`/producto/${producto.slug}`}>
          <img
            src={producto.imagen}
            srcSet={producto.srcset}
            sizes={producto.srcset ? "(max-width: 767px) 50vw, 33vw" : undefined}
            alt={producto.alt}
            width="800"
            height="1000"
            loading={indice < 2 ? "eager" : "lazy"}
            decoding="async"
          />
          {producto.agotado && <span className="etiqueta-agotado">{labels.producto.agotado}</span>}
          <h2>{producto.nombre}</h2>
          <p>{producto.precioTexto}</p>
        </a>
      ))}
    </div>
  );
}
