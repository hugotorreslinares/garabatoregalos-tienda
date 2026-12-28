import { useEffect, useRef, useState } from "react";
import labels from "../../../labels.json";
import { obtenerCategorias, type Categoria } from "../../../lib/categorias";
import type { Configuracion } from "../../../lib/configuracion";
import { obtenerFaqs, type Faq } from "../../../lib/faqs";
import { obtenerMetricas, type Metricas } from "../../../lib/metricas";
import { obtenerProductos, type Producto } from "../../../lib/productos";
import { observarSesion } from "../../../lib/sesion";
import CategoriasPanel from "./CategoriasPanel";
import ConfiguracionForm from "./ConfiguracionForm";
import ProductosPanel from "./ProductosPanel";
import ResumenPanel from "./ResumenPanel";

const SECCIONES_CONFIGURACION = [
  "marca",
  "portada",
  "catalogo",
  "negocio",
  "legal",
  "faqs",
  "avanzado",
];
const CLAVE_AVISO = "admin-aviso";
const CLAVE_SECCION = "admin-seccion";

type Datos = {
  readonly categorias: readonly Categoria[];
  readonly productos: readonly Producto[];
  readonly faqs: readonly Faq[];
  readonly metricas: Metricas;
};

type Props = {
  readonly configuracion: Configuracion;
};

async function cargarDatos(): Promise<Datos> {
  const [categorias, productos, faqs, metricas] = await Promise.all([
    obtenerCategorias(),
    obtenerProductos(),
    obtenerFaqs(),
    obtenerMetricas(),
  ]);
  return { categorias, productos, faqs, metricas };
}

const MENU_TIENDA = [
  { seccion: "productos", etiqueta: labels.admin.pestanaProductos },
  { seccion: "categorias", etiqueta: labels.admin.pestanaCategorias },
  { seccion: "resumen", etiqueta: labels.admin.pestanaResumen },
];

const MENU_CONFIGURACION = [
  { seccion: "marca", etiqueta: labels.admin.secMarca },
  { seccion: "portada", etiqueta: labels.admin.secPortada },
  { seccion: "catalogo", etiqueta: labels.admin.secCatalogo },
  { seccion: "negocio", etiqueta: labels.admin.secNegocio },
  { seccion: "legal", etiqueta: labels.admin.secLegal },
  { seccion: "faqs", etiqueta: labels.admin.faqs },
  { seccion: "avanzado", etiqueta: labels.admin.secAvanzado },
];

export default function AdminPanel({ configuracion }: Props) {
  // undefined = todavía no se sabe si hay sesión.
  const [esAdmin, setEsAdmin] = useState<boolean | undefined>(undefined);
  const [datos, setDatos] = useState<Datos | null>(null);
  const [seccion, setSeccion] = useState("productos");
  // Cada aviso es un objeto nuevo para que la ventana se abra aunque el texto se repita.
  const [aviso, setAviso] = useState<{ readonly texto: string } | null>(null);
  const dialogo = useRef<HTMLDialogElement>(null);

  const mostrarMensaje = (texto: string): void => setAviso({ texto });

  useEffect(() => {
    if (aviso && dialogo.current && !dialogo.current.open) dialogo.current.showModal();
  }, [aviso]);

  useEffect(() => observarSesion((usuario) => setEsAdmin(usuario?.esAdmin === true)), []);

  useEffect(() => {
    if (esAdmin !== true) return;

    // Un aviso guardado antes de recargar la página (guardar configuración) se muestra al volver.
    const avisoGuardado = sessionStorage.getItem(CLAVE_AVISO);
    if (avisoGuardado) {
      sessionStorage.removeItem(CLAVE_AVISO);
      mostrarMensaje(avisoGuardado);
    }
    setSeccion(sessionStorage.getItem(CLAVE_SECCION) ?? "productos");
    sessionStorage.removeItem(CLAVE_SECCION);

    let vigente = true;
    cargarDatos()
      .then((nuevos) => {
        if (vigente) setDatos(nuevos);
      })
      .catch((fallo: unknown) => {
        console.error(fallo);
        if (vigente) mostrarMensaje(labels.error);
      });
    return () => {
      vigente = false;
    };
  }, [esAdmin]);

  const actualizar = (parcial: Partial<Datos>): void =>
    setDatos((actual) => (actual ? { ...actual, ...parcial } : actual));

  async function recargarProductos(): Promise<void> {
    actualizar({ productos: await obtenerProductos() });
  }

  async function recargarCategorias(): Promise<void> {
    actualizar({ categorias: await obtenerCategorias() });
  }

  if (esAdmin === undefined) return null;
  if (esAdmin === false) return <p>{labels.admin.sinAcceso}</p>;

  const esConfiguracion = SECCIONES_CONFIGURACION.includes(seccion);
  const botonMenu = (seccionBoton: string, etiqueta: string) => (
    <button
      key={seccionBoton}
      className={seccion === seccionBoton ? "admin-menu-boton activa" : "admin-menu-boton"}
      type="button"
      onClick={() => setSeccion(seccionBoton)}
    >
      {etiqueta}
    </button>
  );

  return (
    <>
      <section hidden={datos === null}>
        <h1>{labels.admin.titulo}</h1>

        <div className="admin-layout">
          <nav className="admin-menu" aria-label={labels.admin.titulo}>
            <p className="admin-menu-grupo">{labels.admin.menuTienda}</p>
            {MENU_TIENDA.map((item) => botonMenu(item.seccion, item.etiqueta))}
            <p className="admin-menu-grupo">{labels.admin.pestanaConfiguracion}</p>
            {MENU_CONFIGURACION.map((item) => botonMenu(item.seccion, item.etiqueta))}
          </nav>

          <div className="admin-contenido">
            {datos && (
              <>
                <div hidden={!esConfiguracion}>
                  <h2>{labels.admin.configuracion}</h2>
                  <ConfiguracionForm
                    configuracion={configuracion}
                    faqs={datos.faqs}
                    seccion={seccion}
                    alRevelarSeccion={setSeccion}
                    alFallar={mostrarMensaje}
                  />
                </div>

                <div hidden={seccion !== "resumen"}>
                  <ResumenPanel metricas={datos.metricas} regional={configuracion} />
                </div>

                <div hidden={seccion !== "productos"}>
                  <ProductosPanel
                    productos={datos.productos}
                    categorias={datos.categorias}
                    regional={configuracion}
                    recargarProductos={recargarProductos}
                    alMostrarMensaje={mostrarMensaje}
                  />
                </div>

                <div hidden={seccion !== "categorias"}>
                  <CategoriasPanel
                    categorias={datos.categorias}
                    productos={datos.productos}
                    recargarCategorias={recargarCategorias}
                    recargarProductos={recargarProductos}
                    alMostrarMensaje={mostrarMensaje}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      <dialog className="modal" ref={dialogo} aria-labelledby="modal-texto">
        <p id="modal-texto">{aviso?.texto}</p>
        <form method="dialog">
          <button className="btn btn-primario" type="submit">
            {labels.admin.aceptar}
          </button>
        </form>
      </dialog>
    </>
  );
}
