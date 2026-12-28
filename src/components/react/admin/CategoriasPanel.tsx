import { useState, type FormEvent } from "react";
import labels from "../../../labels.json";
import { crearCategoria, eliminarCategoria, type Categoria } from "../../../lib/categorias";
import { asignarCategoria, type Producto } from "../../../lib/productos";
import { intentar } from "../../../lib/requerir";

type Props = {
  readonly categorias: readonly Categoria[];
  readonly productos: readonly Producto[];
  readonly recargarCategorias: () => Promise<void>;
  readonly recargarProductos: () => Promise<void>;
  readonly alMostrarMensaje: (texto: string) => void;
};

export default function CategoriasPanel({
  categorias,
  productos,
  recargarCategorias,
  recargarProductos,
  alMostrarMensaje,
}: Props) {
  const [asignando, setAsignando] = useState<number | null>(null);
  const [marcados, setMarcados] = useState<readonly number[]>([]);
  const [errorNueva, setErrorNueva] = useState("");

  function abrirAsignacion(categoria: Categoria): void {
    if (asignando === categoria.id) {
      setAsignando(null);
      return;
    }
    setMarcados(
      productos
        .filter((producto) => producto.categoriaId === categoria.id)
        .map((producto) => producto.id),
    );
    setAsignando(categoria.id);
  }

  function alternar(id: number): void {
    setMarcados((actual) =>
      actual.includes(id) ? actual.filter((otro) => otro !== id) : [...actual, id],
    );
  }

  // Los productos desmarcados que estaban en la categoría quedan sin categoría.
  function guardarAsignacion(evento: FormEvent<HTMLFormElement>, categoria: Categoria): void {
    evento.preventDefault();
    const quitados = productos
      .filter(
        (producto) => producto.categoriaId === categoria.id && !marcados.includes(producto.id),
      )
      .map((producto) => producto.id);

    void intentar(
      async () => {
        await asignarCategoria(marcados, categoria.id);
        await asignarCategoria(quitados, null);
        setAsignando(null);
        await recargarProductos();
        alMostrarMensaje(labels.admin.guardado);
      },
      () => alMostrarMensaje(labels.error),
    );
  }

  function quitarCategoria(categoria: Categoria): void {
    if (!window.confirm(labels.admin.confirmarEliminarCategoria)) return;
    void intentar(
      async () => {
        await eliminarCategoria(categoria.id);
        await recargarCategorias();
      },
      () => alMostrarMensaje(labels.error),
    );
  }

  function nuevaCategoria(evento: FormEvent<HTMLFormElement>): void {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const nombre = String(new FormData(formulario).get("categoriaNombre") ?? "");
    setErrorNueva("");
    void intentar(
      async () => {
        await crearCategoria(nombre);
        formulario.reset();
        await recargarCategorias();
      },
      (error) => setErrorNueva(error instanceof Error ? error.message : labels.error),
    );
  }

  return (
    <section className="paso">
      <h2>{labels.admin.categorias}</h2>
      <p className="ayuda">{labels.admin.categoriasAyuda}</p>
      <ul className="lista">
        {categorias.map((categoria) => (
          <li key={categoria.id} className="fila-admin">
            <span>{categoria.nombre}</span>
            <button className="enlace" type="button" onClick={() => abrirAsignacion(categoria)}>
              {labels.admin.asignarProductos}
            </button>
            <button className="enlace" type="button" onClick={() => quitarCategoria(categoria)}>
              {labels.admin.eliminar}
            </button>
            {asignando === categoria.id && (
              <form
                className="asignacion"
                onSubmit={(evento) => guardarAsignacion(evento, categoria)}
              >
                {productos.length === 0 && labels.admin.sinProductos}
                {productos.map((producto) => (
                  <label key={producto.id} className="casilla">
                    <input
                      type="checkbox"
                      checked={marcados.includes(producto.id)}
                      onChange={() => alternar(producto.id)}
                    />
                    {` ${producto.nombre}`}
                  </label>
                ))}
                {productos.length > 0 && (
                  <button className="btn" type="submit">
                    {labels.admin.guardarAsignacion}
                  </button>
                )}
              </form>
            )}
          </li>
        ))}
      </ul>
      <form className="acciones" onSubmit={nuevaCategoria}>
        <input
          name="categoriaNombre"
          maxLength={60}
          placeholder={labels.admin.categoriaNombre}
          aria-label={labels.admin.categoriaNombre}
        />
        <button className="btn" type="submit">
          {labels.admin.agregarCategoria}
        </button>
      </form>
      <p className="ayuda" role="alert" hidden={errorNueva === ""}>
        {errorNueva}
      </p>
    </section>
  );
}
