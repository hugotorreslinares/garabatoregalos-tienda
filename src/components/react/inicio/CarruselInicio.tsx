import { useEffect, useRef, useState } from "react";
import labels from "../../../labels.json";

type Diapositiva = {
  readonly src: string;
  readonly alt: string;
  readonly texto: string;
  readonly enlace: string;
};

type Props = {
  readonly diapositivas: readonly Diapositiva[];
  readonly titulo: string;
  readonly etiqueta: string;
};

// Diapositiva más visible según el desplazamiento actual.
function indiceVisible(pista: HTMLElement): number {
  const posicion = pista.scrollLeft;
  const diapositivas = [...pista.children] as HTMLElement[];
  return diapositivas.reduce(
    (mejor, diapositiva, indice) =>
      Math.abs(diapositiva.offsetLeft - posicion) <
      Math.abs((diapositivas[mejor]?.offsetLeft ?? 0) - posicion)
        ? indice
        : mejor,
    0,
  );
}

export default function CarruselInicio({ diapositivas, titulo, etiqueta }: Props) {
  const pista = useRef<HTMLUListElement>(null);
  const [activo, setActivo] = useState(0);
  const total = diapositivas.length;

  useEffect(() => {
    const elemento = pista.current;
    if (!elemento) return;
    const alDesplazar = (): void => setActivo(indiceVisible(elemento));
    elemento.addEventListener("scroll", alDesplazar, { passive: true });
    return () => elemento.removeEventListener("scroll", alDesplazar);
  }, []);

  // Calcula la vecina desde la posición real del desplazamiento, no desde el estado (puede estar atrasado).
  function irAVecina(paso: number): void {
    const elemento = pista.current;
    if (elemento) irA(indiceVisible(elemento) + paso);
  }

  function irA(indice: number): void {
    const elemento = pista.current;
    if (!elemento) return;
    const items = [...elemento.children] as HTMLElement[];
    const destino = items[(indice + items.length) % items.length];
    elemento.scrollTo({ left: destino?.offsetLeft ?? 0, behavior: "smooth" });
  }

  return (
    <section className="carrusel-inicio" aria-label={etiqueta}>
      {titulo && <h2 className="titulo-seccion">{titulo}</h2>}
      <div className="carrusel-marco">
        <ul className="carrusel-diapositivas" ref={pista} tabIndex={0} aria-label={etiqueta}>
          {diapositivas.map((diapositiva, indice) => {
            const contenido = (
              <>
                <img
                  src={diapositiva.src}
                  alt={diapositiva.alt}
                  width={1600}
                  height={900}
                  loading={indice === 0 ? "eager" : "lazy"}
                  decoding="async"
                />
                {diapositiva.texto && <p className="diapositiva-texto">{diapositiva.texto}</p>}
              </>
            );
            return (
              <li key={`${diapositiva.src}-${indice}`} className="diapositiva">
                {diapositiva.enlace ? (
                  <a className="diapositiva-enlace" href={diapositiva.enlace}>
                    {contenido}
                  </a>
                ) : (
                  contenido
                )}
              </li>
            );
          })}
        </ul>

        {total > 1 && (
          <>
            <button
              className="carrusel-control izq"
              type="button"
              aria-label={labels.inicio.anterior}
              onClick={() => irAVecina(-1)}
            >
              &lt;
            </button>
            <button
              className="carrusel-control der"
              type="button"
              aria-label={labels.inicio.siguiente}
              onClick={() => irAVecina(1)}
            >
              &gt;
            </button>
            <span className="carrusel-contador">{`${activo + 1} / ${total}`}</span>
            <div className="puntos">
              {diapositivas.map((_, indice) => (
                <button
                  key={indice}
                  className="punto"
                  type="button"
                  aria-label={labels.inicio.irA.replace("{n}", String(indice + 1))}
                  aria-current={indice === activo ? "true" : undefined}
                  onClick={() => irA(indice)}
                ></button>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
