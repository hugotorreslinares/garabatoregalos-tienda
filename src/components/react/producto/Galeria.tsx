import { useState } from "react";
import labels from "../../../labels.json";
import { srcsetImagen } from "../../../lib/imagenes";

type Props = {
  readonly imagenes: readonly string[];
  readonly imagenesAlt: readonly string[];
  readonly nombre: string;
};

export default function Galeria({ imagenes, imagenesAlt, nombre }: Props) {
  const [indice, setIndice] = useState(0);
  const total = imagenes.length;

  // Da la vuelta en ambos sentidos.
  const mostrar = (nuevo: number): void => setIndice((nuevo + total) % total);

  return (
    <div className="galeria">
      <section className="carrusel">
        <div className="carrusel-pista" style={{ transform: `translateX(-${indice * 100}%)` }}>
          {imagenes.map((src, posicion) => (
            <img
              key={src}
              src={src}
              srcSet={srcsetImagen(src)}
              sizes="(max-width: 900px) 100vw, 900px"
              alt={imagenesAlt[posicion] ?? nombre}
              width={800}
              height={1000}
              loading={posicion === 0 ? "eager" : "lazy"}
              fetchPriority={posicion === 0 ? "high" : undefined}
              decoding="async"
            />
          ))}
        </div>
        <button
          type="button"
          className="carrusel-control izq"
          aria-label={labels.producto.anterior}
          onClick={() => mostrar(indice - 1)}
        >
          &lt;
        </button>
        <button
          type="button"
          className="carrusel-control der"
          aria-label={labels.producto.siguiente}
          onClick={() => mostrar(indice + 1)}
        >
          &gt;
        </button>
        <p className="carrusel-contador">{`${indice + 1} / ${total}`}</p>
      </section>

      {total > 1 && (
        <ul className="miniaturas">
          {imagenes.map((src, posicion) => (
            <li key={src}>
              <button
                type="button"
                className="miniatura"
                aria-label={labels.producto.miniatura.replace("{n}", String(posicion + 1))}
                aria-current={posicion === indice ? "true" : undefined}
                onClick={() => mostrar(posicion)}
              >
                <img src={src} alt="" width={800} height={1000} loading="lazy" decoding="async" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
