import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import labels from "../../../labels.json";
import type { Categoria } from "../../../lib/categorias";
import { slugify } from "../../../lib/categorias";
import type { Configuracion } from "../../../lib/configuracion";
import { formatearPrecio } from "../../../lib/formato";
import {
  MAX_IMAGENES,
  TIPOS_IMAGEN,
  actualizarProducto,
  crearProducto,
  eliminarImagenes,
  eliminarProducto,
  parsearVariantes,
  subirImagen,
  textoVariantes,
  type DatosProducto,
  type Disponibilidad,
  type Producto,
} from "../../../lib/productos";
import { intentar, requerir } from "../../../lib/requerir";

type Imagen = {
  readonly url: string;
  readonly ruta?: string;
  readonly archivo?: File;
  alt: string;
};

type Props = {
  readonly productos: readonly Producto[];
  readonly categorias: readonly Categoria[];
  readonly regional: Pick<Configuracion, "moneda" | "locale">;
  readonly recargarProductos: () => Promise<void>;
  readonly alMostrarMensaje: (texto: string) => void;
};

function nombreCategoria(categorias: readonly Categoria[], id: number | null): string {
  return categorias.find((categoria) => categoria.id === id)?.nombre ?? labels.admin.sinCategoria;
}

export default function ProductosPanel({
  productos,
  categorias,
  regional,
  recargarProductos,
  alMostrarMensaje,
}: Props) {
  const [abierto, setAbierto] = useState(false);
  const [editando, setEditando] = useState<Producto | null>(null);
  // Cambiar la clave vuelve a montar el formulario con los valores del producto elegido.
  const [claveFormulario, setClaveFormulario] = useState(0);
  const [imagenes, setImagenes] = useState<Imagen[]>([]);
  const [slug, setSlug] = useState("");
  const [slugAuto, setSlugAuto] = useState(true);
  const [nombreActual, setNombreActual] = useState("");
  const contenedor = useRef<HTMLDivElement>(null);
  const pendienteScroll = useRef(false);

  const reabrir = (producto: Producto | null, imagenesIniciales: Imagen[]): void => {
    setEditando(producto);
    setImagenes(imagenesIniciales);
    setSlug(producto?.slug ?? "");
    setSlugAuto(producto === null);
    setNombreActual(producto?.nombre ?? "");
    setClaveFormulario((actual) => actual + 1);
    setAbierto(true);
  };

  function nuevo(): void {
    reabrir(null, []);
    pendienteScroll.current = true;
    requestAnimationFrame(() => {
      if (pendienteScroll.current)
        contenedor.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      pendienteScroll.current = false;
    });
  }

  function editar(producto: Producto): void {
    reabrir(
      producto,
      producto.imagenes.map((url, indice) => ({
        url,
        ruta: producto.rutas[indice],
        alt: producto.imagenesAlt[indice] ?? "",
      })),
    );
  }

  function cerrar(): void {
    imagenes.forEach((imagen) => {
      if (imagen.archivo) URL.revokeObjectURL(imagen.url);
    });
    setImagenes([]);
    setEditando(null);
    setAbierto(false);
  }

  function agregarFotos(evento: ChangeEvent<HTMLInputElement>): void {
    const entrada = evento.currentTarget;
    const seleccionados = Array.from(entrada.files ?? []).filter((archivo) =>
      TIPOS_IMAGEN.includes(archivo.type),
    );
    const disponibles = MAX_IMAGENES - imagenes.length;
    if (seleccionados.length > disponibles) alMostrarMensaje(labels.admin.limite);

    setImagenes((actual) => [
      ...actual,
      ...seleccionados.slice(0, Math.max(disponibles, 0)).map((archivo) => ({
        url: URL.createObjectURL(archivo),
        archivo,
        alt: nombreActual.trim(),
      })),
    ]);
    entrada.value = "";
  }

  function quitarFoto(indice: number): void {
    const imagen = requerir(imagenes[indice], `imagen ${indice}`);
    if (imagen.archivo) URL.revokeObjectURL(imagen.url);
    setImagenes((actual) => actual.filter((_, posicion) => posicion !== indice));
  }

  function cambiarAlt(indice: number, alt: string): void {
    setImagenes((actual) =>
      actual.map((imagen, posicion) => (posicion === indice ? { ...imagen, alt } : imagen)),
    );
  }

  async function guardar(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();
    const datos = new FormData(evento.currentTarget);
    const texto = (nombre: string): string => String(datos.get(nombre) ?? "").trim();

    try {
      // Los campos SEO y el alt de cada foto son opcionales: se derivan del nombre y la descripción.
      const nombre = texto("nombre");
      const descripcion = texto("descripcion");
      const inventario = String(datos.get("stock") ?? "");
      const variantes = parsearVariantes(String(datos.get("variantes") ?? ""));
      // Con variantes, el inventario se lleva por variante.
      const stock = inventario === "" || variantes.length > 0 ? null : Number(inventario);

      const datosProducto: DatosProducto = {
        nombre,
        precio: Number(datos.get("precio")),
        descripcion,
        slug: slug.trim(),
        tituloSeo: texto("tituloSeo") || nombre.slice(0, 60),
        descripcionSeo: texto("descripcionSeo") || descripcion.slice(0, 160),
        sku: texto("sku") || null,
        categoriaId: Number(datos.get("categoria")) || null,
        disponibilidad: String(datos.get("disponibilidad")) as Disponibilidad,
        destacado: datos.get("destacado") === "on",
        stock,
        variantes,
        imagenesAlt: imagenes.map((imagen) => imagen.alt.trim() || nombre),
      };

      const rutas: string[] = [];
      for (const imagen of imagenes) {
        if (imagen.ruta) {
          rutas.push(imagen.ruta);
        } else {
          rutas.push(await subirImagen(requerir(imagen.archivo, "archivo")));
        }
      }

      if (editando) {
        await actualizarProducto(editando.id, datosProducto, rutas);
        await eliminarImagenes(editando.rutas.filter((ruta) => !rutas.includes(ruta)));
      } else {
        await crearProducto(datosProducto, rutas);
      }

      cerrar();
      await recargarProductos();
      alMostrarMensaje(labels.admin.guardado);
    } catch (fallo) {
      console.error(fallo);
      alMostrarMensaje(fallo instanceof Error ? fallo.message : labels.error);
    }
  }

  function eliminar(producto: Producto): void {
    if (!window.confirm(labels.admin.confirmarEliminar)) return;

    void intentar(
      async () => {
        await eliminarProducto(producto);
        if (editando?.id === producto.id) cerrar();
        await recargarProductos();
        alMostrarMensaje(labels.admin.eliminado);
      },
      () => alMostrarMensaje(labels.error),
    );
  }

  const disponibilidadInicial: Disponibilidad = editando?.disponibilidad ?? "en_existencia";

  return (
    <>
      <button className="btn" type="button" onClick={nuevo}>
        {labels.admin.nuevoProducto}
      </button>

      <div className="formulario-contenedor" ref={contenedor} hidden={!abierto}>
        <h2>
          {editando
            ? `${labels.admin.editandoProducto}: ${editando.nombre}`
            : labels.admin.nuevoProducto}
        </h2>
        <form
          key={claveFormulario}
          className="formulario-producto"
          onSubmit={(evento) => void guardar(evento)}
        >
          <p className="ayuda">{labels.admin.camposObligatorios}</p>
          <fieldset className="paso">
            <legend>
              <span className="etiqueta">
                {labels.admin.paso1}{" "}
                <span className="obligatorio" aria-hidden="true">
                  *
                </span>
              </span>
            </legend>
            <label className="zona-fotos">
              <span className="btn">{labels.admin.elegirFotos}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                hidden
                onChange={agregarFotos}
              />
            </label>
            <p className="ayuda">
              {imagenes.length === 0
                ? labels.admin.sinImagenes
                : labels.admin.contadorImagenes
                    .replace("{n}", String(imagenes.length))
                    .replace("{max}", String(MAX_IMAGENES))}
            </p>
            <p className="ayuda">{labels.admin.maximoImagenes}</p>
            <ul className="miniaturas">
              {imagenes.map((imagen, indice) => (
                <li key={`${imagen.url}-${indice}`} className="miniatura">
                  <img src={imagen.url} alt="" />
                  <input
                    type="text"
                    value={imagen.alt}
                    placeholder={labels.admin.alt}
                    aria-label={labels.admin.alt}
                    onChange={(evento) => cambiarAlt(indice, evento.currentTarget.value)}
                  />
                  <button className="enlace" type="button" onClick={() => quitarFoto(indice)}>
                    {labels.admin.quitar}
                  </button>
                </li>
              ))}
            </ul>
          </fieldset>

          <fieldset className="paso">
            <legend>{labels.admin.paso2}</legend>
            <label className="campo">
              {labels.admin.categoria}
              <select
                name="categoria"
                defaultValue={editando?.categoriaId == null ? "" : String(editando.categoriaId)}
              >
                <option value="">{labels.admin.sinCategoria}</option>
                {categorias.map((categoria) => (
                  <option key={categoria.id} value={String(categoria.id)}>
                    {categoria.nombre}
                  </option>
                ))}
              </select>
            </label>
            <label className="campo">
              <span className="etiqueta">
                {labels.admin.nombre}{" "}
                <span className="obligatorio" aria-hidden="true">
                  *
                </span>
              </span>
              <input
                name="nombre"
                required
                defaultValue={editando?.nombre ?? ""}
                onChange={(evento) => {
                  const valor = evento.currentTarget.value;
                  setNombreActual(valor);
                  if (slugAuto) setSlug(slugify(valor));
                }}
              />
            </label>
            <label className="campo">
              <span className="etiqueta">
                {labels.admin.precio}{" "}
                <span className="obligatorio" aria-hidden="true">
                  *
                </span>
              </span>
              <input
                name="precio"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                required
                defaultValue={editando ? String(editando.precio) : ""}
              />
            </label>
            <label className="campo">
              <span className="etiqueta">
                {labels.admin.descripcion}{" "}
                <span className="obligatorio" aria-hidden="true">
                  *
                </span>
              </span>
              <textarea
                name="descripcion"
                rows={4}
                required
                defaultValue={editando?.descripcion ?? ""}
              />
              <span className="ayuda">{labels.admin.descripcionAyuda}</span>
            </label>
          </fieldset>

          <fieldset className="paso">
            <legend>{labels.admin.paso3}</legend>
            <label className="opcion">
              <input
                type="radio"
                name="disponibilidad"
                value="en_existencia"
                defaultChecked={disponibilidadInicial === "en_existencia"}
              />
              {labels.admin.disponibilidadEnExistencia}
            </label>
            <label className="opcion">
              <input
                type="radio"
                name="disponibilidad"
                value="agotado"
                defaultChecked={disponibilidadInicial === "agotado"}
              />
              {labels.admin.disponibilidadAgotado}
            </label>
            <label className="campo">
              {labels.admin.stock}
              <input
                name="stock"
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                defaultValue={editando?.stock == null ? "" : String(editando.stock)}
              />
              <span className="ayuda">{labels.admin.stockAyuda}</span>
            </label>
            <label className="campo">
              {labels.admin.variantes}
              <input
                name="variantes"
                defaultValue={editando ? textoVariantes(editando.variantes) : ""}
              />
              <span className="ayuda">{labels.admin.variantesAyuda}</span>
            </label>
            <label className="casilla">
              <input
                name="destacado"
                type="checkbox"
                defaultChecked={editando?.destacado ?? false}
              />
              {labels.admin.destacado}
            </label>
            <span className="ayuda">{labels.admin.destacadoAyuda}</span>
          </fieldset>

          <details className="seo">
            <summary>{labels.admin.seoOpcional}</summary>
            <p className="ayuda">{labels.admin.seoAyuda}</p>
            <label className="campo">
              <span className="etiqueta">
                {labels.admin.slug}{" "}
                <span className="obligatorio" aria-hidden="true">
                  *
                </span>
              </span>
              <input
                name="slug"
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                required
                value={slug}
                onChange={(evento) => {
                  setSlug(evento.currentTarget.value);
                  setSlugAuto(false);
                }}
              />
            </label>
            <label className="campo">
              {labels.admin.tituloSeo}
              <input
                name="tituloSeo"
                minLength={10}
                maxLength={60}
                defaultValue={editando?.tituloSeo ?? ""}
              />
            </label>
            <label className="campo">
              {labels.admin.descripcionSeo}
              <textarea
                name="descripcionSeo"
                minLength={50}
                maxLength={160}
                rows={3}
                defaultValue={editando?.descripcionSeo ?? ""}
              />
            </label>
            <label className="campo">
              {labels.admin.sku}
              <input name="sku" defaultValue={editando?.sku ?? ""} />
            </label>
          </details>

          <div className="acciones barra-fija">
            <button className="btn btn-primario" type="submit">
              {labels.admin.guardar}
            </button>
            {editando && (
              <button className="btn" type="button" onClick={cerrar}>
                {labels.admin.cancelar}
              </button>
            )}
          </div>
        </form>
      </div>

      <h2>{labels.admin.lista}</h2>
      <ul className="lista">
        {productos.map((producto) => (
          <li key={producto.id} className="fila-admin">
            <p>
              {producto.nombre} · {formatearPrecio(producto.precio, regional)} ·{" "}
              {producto.disponibilidad} · {nombreCategoria(categorias, producto.categoriaId)}
            </p>
            <p>
              <button className="enlace" type="button" onClick={() => editar(producto)}>
                {labels.admin.editar}
              </button>
              <button className="enlace" type="button" onClick={() => eliminar(producto)}>
                {labels.admin.eliminar}
              </button>
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}
