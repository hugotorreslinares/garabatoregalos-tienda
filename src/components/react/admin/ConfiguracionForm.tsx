import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import labels from "../../../labels.json";
import { requerir } from "../../../lib/requerir";
import {
  MAX_DIAPOSITIVAS,
  eliminarArchivoSitio,
  guardarConfiguracion,
  subirDiapositiva,
  subirImagenHero,
  subirLogo,
  urlArchivoSitio,
  type Configuracion,
  type Diapositiva,
  type Hero,
} from "../../../lib/configuracion";
import { MAX_FAQS, guardarFaqs, type Faq } from "../../../lib/faqs";
import { FUENTES_HERO } from "../../../lib/tipografia";
import { TEMAS } from "../../../lib/temas";

type ItemCarrusel = {
  readonly id: number;
  readonly tipo: "existente" | "nueva";
  readonly ruta?: string;
  readonly archivo?: File;
  readonly url: string;
  alt: string;
  enlace: string;
  texto: string;
};

type FaqFila = Faq & { readonly id: number };

type Props = {
  readonly configuracion: Configuracion;
  readonly faqs: readonly Faq[];
  readonly seccion: string;
  readonly alRevelarSeccion: (seccion: string) => void;
  readonly alFallar: (texto: string) => void;
};

const CLAVE_AVISO = "admin-aviso";
const CLAVE_SECCION = "admin-seccion";

// Devuelve el archivo subido, o null si el campo está vacío.
function archivoDe(datos: FormData, nombre: string): File | null {
  const valor = datos.get(nombre);
  return valor instanceof File && valor.size > 0 ? valor : null;
}

export default function ConfiguracionForm({
  configuracion,
  faqs,
  seccion,
  alRevelarSeccion,
  alFallar,
}: Props) {
  const siguienteId = useRef(0);
  const nuevoId = (): number => {
    siguienteId.current += 1;
    return siguienteId.current;
  };

  const [carrusel, setCarrusel] = useState<ItemCarrusel[]>(() =>
    configuracion.carrusel.map((diapositiva) => ({
      id: nuevoId(),
      tipo: "existente",
      ruta: diapositiva.ruta,
      url: urlArchivoSitio(diapositiva.ruta),
      alt: diapositiva.alt,
      enlace: diapositiva.enlace,
      texto: diapositiva.texto,
    })),
  );
  const [faqsFilas, setFaqsFilas] = useState<FaqFila[]>(() =>
    faqs.map((faq) => ({ id: nuevoId(), ...faq })),
  );

  const actualizarItem = (
    id: number,
    cambios: Partial<Pick<ItemCarrusel, "alt" | "enlace" | "texto">>,
  ): void =>
    setCarrusel((actual) =>
      actual.map((item) => (item.id === id ? { ...item, ...cambios } : item)),
    );

  function quitarItem(item: ItemCarrusel): void {
    if (item.tipo === "nueva") URL.revokeObjectURL(item.url);
    setCarrusel((actual) => actual.filter((otro) => otro.id !== item.id));
  }

  function agregarArchivos(evento: ChangeEvent<HTMLInputElement>): void {
    const entrada = evento.currentTarget;
    const nuevos = Array.from(entrada.files ?? []);
    const espacio = Math.max(MAX_DIAPOSITIVAS - carrusel.length, 0);
    const añadidos = nuevos.slice(0, espacio).map((archivo): ItemCarrusel => ({
      id: nuevoId(),
      tipo: "nueva",
      archivo,
      url: URL.createObjectURL(archivo),
      alt: "",
      enlace: "",
      texto: "",
    }));
    setCarrusel((actual) => [...actual, ...añadidos]);
    entrada.value = "";
    if (nuevos.length > espacio) alFallar(labels.admin.carruselLimite);
  }

  function agregarFaq(): void {
    if (faqsFilas.length >= MAX_FAQS) return;
    setFaqsFilas((actual) => [...actual, { id: nuevoId(), pregunta: "", respuesta: "" }]);
  }

  async function guardarCarrusel(): Promise<Diapositiva[]> {
    if (carrusel.some((item) => !item.alt.trim())) {
      throw new Error("Cada imagen del carrusel necesita un texto alternativo.");
    }

    const diapositivas: Diapositiva[] = [];
    for (const item of carrusel) {
      const ruta =
        item.tipo === "existente"
          ? (item.ruta ?? "")
          : await subirDiapositiva(requerir(item.archivo, "archivo"));
      diapositivas.push({
        ruta,
        alt: item.alt.trim(),
        enlace: item.enlace,
        texto: item.texto.trim(),
      });
    }
    return diapositivas;
  }

  async function guardar(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const datos = new FormData(formulario);
    const texto = (nombre: string): string => String(datos.get(nombre) ?? "").trim();

    try {
      const logoAnterior = configuracion.logo;
      const archivoLogo = archivoDe(datos, "logo");
      const logo = archivoLogo
        ? await subirLogo(archivoLogo)
        : datos.get("quitarLogo") === "on"
          ? null
          : logoAnterior;

      const heroAnterior = configuracion.hero.imagen;
      const archivoHero = archivoDe(datos, "heroImagen");
      const heroImagen = archivoHero
        ? await subirImagenHero(archivoHero)
        : datos.get("quitarHero") === "on"
          ? null
          : heroAnterior;

      const diapositivas = await guardarCarrusel();
      const rutasFinales = new Set(diapositivas.map((diapositiva) => diapositiva.ruta));
      const carruselQuitado = configuracion.carrusel.filter(
        (diapositiva) => !rutasFinales.has(diapositiva.ruta),
      );

      const hero: Hero = {
        imagen: heroImagen,
        texto: texto("heroTexto"),
        fuente: texto("heroFuente"),
        tamano: {
          valor: Number(texto("heroTamanoValor")),
          unidad: texto("heroTamanoUnidad") as Hero["tamano"]["unidad"],
        },
        alturaEscritorio: Number(texto("heroAlturaEscritorio")),
        alturaMovil: Number(texto("heroAlturaMovil")),
        enlace: texto("heroEnlace"),
      };

      const config: Configuracion = {
        hero,
        carrusel: diapositivas,
        tituloCarrusel: texto("tituloCarrusel"),
        tituloDestacados: texto("tituloDestacados"),
        tema: texto("tema"),
        titulo: texto("titulo"),
        tituloCatalogo: texto("tituloCatalogo"),
        descripcionInicio: texto("descripcionInicio"),
        creditos: texto("creditos"),
        logo,
        cssAdicional: String(datos.get("cssAdicional") ?? ""),
        moneda: texto("moneda").toUpperCase(),
        locale: texto("locale"),
        resenasActivas: datos.get("resenas") === "on",
        legal: {
          terminos: texto("legalTerminos"),
          privacidad: texto("legalPrivacidad"),
        },
        negocio: {
          nombre: texto("negocioNombre"),
          ciudad: texto("negocioCiudad"),
          correo: texto("negocioCorreo"),
          telefono: texto("negocioTelefono"),
          redes: texto("redes")
            .split("\n")
            .map((linea) => linea.trim())
            .filter(Boolean),
        },
      };

      await guardarConfiguracion(config);
      await guardarFaqs(faqsFilas.map(({ pregunta, respuesta }) => ({ pregunta, respuesta })));
      if (logoAnterior && logoAnterior !== logo) await eliminarArchivoSitio(logoAnterior);
      if (heroAnterior && heroAnterior !== heroImagen) await eliminarArchivoSitio(heroAnterior);
      for (const diapositiva of carruselQuitado) await eliminarArchivoSitio(diapositiva.ruta);
      sessionStorage.setItem(CLAVE_AVISO, labels.admin.configuracionGuardada);
      sessionStorage.setItem(CLAVE_SECCION, seccion);
      location.reload();
    } catch (fallo) {
      console.error(fallo);
      alFallar(labels.error);
    }
  }

  const visible = (subseccion: string): boolean => seccion === subseccion;

  const formulario = useRef<HTMLFormElement>(null);

  // Un campo inválido dentro de un bloque colapsado o de otra sección no es enfocable: se muestra antes de validar.
  useEffect(() => {
    const elemento = formulario.current;
    if (!elemento) return;
    const revelar = (evento: Event): void => {
      const campoInvalido = evento.target as HTMLElement;
      campoInvalido.closest("details")?.setAttribute("open", "");
      const subseccion = campoInvalido.closest<HTMLElement>("[data-subpanel]")?.dataset.subpanel;
      if (subseccion) alRevelarSeccion(subseccion);
    };
    elemento.addEventListener("invalid", revelar, true);
    return () => elemento.removeEventListener("invalid", revelar, true);
  }, [alRevelarSeccion]);

  return (
    <form
      ref={formulario}
      className="formulario-producto"
      onSubmit={(evento) => void guardar(evento)}
    >
      <p className="ayuda">{labels.admin.camposObligatorios}</p>

      <div className="subseccion" hidden={!visible("marca")}>
        <h3>{labels.admin.secMarca}</h3>
        <label className="campo">
          <span className="etiqueta">
            {labels.admin.titulo_tienda}{" "}
            <span className="obligatorio" aria-hidden="true">
              *
            </span>
          </span>
          <input name="titulo" defaultValue={configuracion.titulo} maxLength={60} required />
        </label>
        <label className="campo">
          {labels.admin.creditos}
          <input name="creditos" defaultValue={configuracion.creditos} maxLength={120} />
        </label>
        <div className="campo">
          <span>{labels.admin.logo}</span>
          {configuracion.logo && (
            <img className="logo-preview" src={urlArchivoSitio(configuracion.logo)} alt="" />
          )}
          <input type="file" name="logo" accept="image/jpeg,image/png,image/webp,image/svg+xml" />
          <label className="casilla">
            <input name="quitarLogo" type="checkbox" />
            {labels.admin.quitarLogo}
          </label>
        </div>
        <label className="campo">
          {labels.admin.tema}
          <select name="tema" defaultValue={configuracion.tema}>
            {TEMAS.map((tema) => (
              <option key={tema.clave} value={tema.clave}>
                {tema.etiqueta}
              </option>
            ))}
          </select>
          <span className="ayuda">
            {TEMAS.find((tema) => tema.clave === configuracion.tema)?.descripcion}
          </span>
        </label>
      </div>

      <div className="subseccion" hidden={!visible("portada")}>
        <h3>{labels.admin.secPortada}</h3>
        <details className="seccion" open>
          <summary>{labels.admin.heroTitulo}</summary>
          <div className="paso">
            <span className="ayuda">{labels.admin.heroAyuda}</span>
            {configuracion.hero.imagen && (
              <img
                className="logo-preview"
                src={urlArchivoSitio(configuracion.hero.imagen)}
                alt=""
              />
            )}
            <input type="file" name="heroImagen" accept="image/jpeg,image/png,image/webp" />
            <label className="casilla">
              <input name="quitarHero" type="checkbox" />
              {labels.admin.heroQuitar}
            </label>
            <label className="campo">
              {labels.admin.heroTexto}
              <input name="heroTexto" defaultValue={configuracion.hero.texto} maxLength={120} />
            </label>
            <label className="campo">
              {labels.admin.heroFuente}
              <select name="heroFuente" defaultValue={configuracion.hero.fuente}>
                {FUENTES_HERO.map((fuente) => (
                  <option key={fuente.clave} value={fuente.clave}>
                    {fuente.etiqueta}
                  </option>
                ))}
              </select>
            </label>
            <div className="campo-doble">
              <label className="campo">
                <span className="etiqueta">
                  {labels.admin.heroTamanoValor}{" "}
                  <span className="obligatorio" aria-hidden="true">
                    *
                  </span>
                </span>
                <input
                  name="heroTamanoValor"
                  type="number"
                  min="0.5"
                  max="200"
                  step="0.5"
                  defaultValue={configuracion.hero.tamano.valor}
                  required
                />
              </label>
              <label className="campo">
                {labels.admin.heroTamanoUnidad}
                <select name="heroTamanoUnidad" defaultValue={configuracion.hero.tamano.unidad}>
                  <option value="px">px</option>
                  <option value="em">em</option>
                </select>
              </label>
            </div>
            <span className="ayuda">{labels.admin.heroTamanoAyuda}</span>
            <div className="campo-doble">
              <label className="campo">
                <span className="etiqueta">
                  {labels.admin.heroAlturaEscritorio}{" "}
                  <span className="obligatorio" aria-hidden="true">
                    *
                  </span>
                </span>
                <input
                  name="heroAlturaEscritorio"
                  type="number"
                  min="200"
                  max="900"
                  step="1"
                  defaultValue={configuracion.hero.alturaEscritorio}
                  required
                />
              </label>
              <label className="campo">
                <span className="etiqueta">
                  {labels.admin.heroAlturaMovil}{" "}
                  <span className="obligatorio" aria-hidden="true">
                    *
                  </span>
                </span>
                <input
                  name="heroAlturaMovil"
                  type="number"
                  min="160"
                  max="700"
                  step="1"
                  defaultValue={configuracion.hero.alturaMovil}
                  required
                />
              </label>
            </div>
            <label className="campo">
              {labels.admin.heroEnlace}
              <input name="heroEnlace" defaultValue={configuracion.hero.enlace} maxLength={300} />
              <span className="ayuda">{labels.admin.heroEnlaceAyuda}</span>
            </label>
            <span className="ayuda">{labels.admin.heroImagenIdeal}</span>
          </div>
        </details>

        <details className="seccion" open>
          <summary>{labels.admin.carruselTitulo}</summary>
          <div className="paso">
            <label className="campo">
              {labels.admin.tituloCarrusel}
              <input
                name="tituloCarrusel"
                defaultValue={configuracion.tituloCarrusel}
                maxLength={60}
              />
              <span className="ayuda">{labels.admin.tituloVacioAyuda}</span>
            </label>
            <span className="ayuda">{labels.admin.carruselAyuda}</span>
            <ul className="lista">
              {carrusel.map((item) => (
                <li key={item.id} className="fila-cuenta">
                  <img src={item.url} alt="" width={96} height={54} />
                  <input
                    value={item.alt}
                    maxLength={150}
                    required
                    placeholder={labels.admin.carruselAlt}
                    aria-label={labels.admin.carruselAlt}
                    onChange={(evento) =>
                      actualizarItem(item.id, { alt: evento.currentTarget.value })
                    }
                  />
                  <input
                    value={item.texto}
                    maxLength={120}
                    placeholder={labels.admin.carruselTexto}
                    aria-label={labels.admin.carruselTexto}
                    onChange={(evento) =>
                      actualizarItem(item.id, { texto: evento.currentTarget.value })
                    }
                  />
                  <input
                    value={item.enlace}
                    maxLength={300}
                    placeholder={labels.admin.carruselEnlace}
                    aria-label={labels.admin.carruselEnlace}
                    onChange={(evento) =>
                      actualizarItem(item.id, { enlace: evento.currentTarget.value.trim() })
                    }
                  />
                  <button type="button" className="enlace" onClick={() => quitarItem(item)}>
                    {labels.admin.carruselQuitar}
                  </button>
                </li>
              ))}
            </ul>
            <input
              type="file"
              name="carrusel"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={agregarArchivos}
            />
            <span className="ayuda">{labels.admin.carruselLimite}</span>
          </div>
        </details>

        <label className="campo">
          {labels.admin.tituloDestacados}
          <input
            name="tituloDestacados"
            defaultValue={configuracion.tituloDestacados}
            maxLength={60}
          />
          <span className="ayuda">{labels.admin.tituloVacioAyuda}</span>
        </label>
        <label className="campo">
          {labels.admin.descripcionInicio}
          <textarea
            name="descripcionInicio"
            rows={2}
            maxLength={160}
            defaultValue={configuracion.descripcionInicio}
          />
        </label>
      </div>

      <div className="subseccion" hidden={!visible("catalogo")}>
        <h3>{labels.admin.secCatalogo}</h3>
        <label className="campo">
          <span className="etiqueta">
            {labels.admin.tituloCatalogo}{" "}
            <span className="obligatorio" aria-hidden="true">
              *
            </span>
          </span>
          <input
            name="tituloCatalogo"
            defaultValue={configuracion.tituloCatalogo}
            maxLength={60}
            required
          />
        </label>
        <label className="campo">
          <span className="etiqueta">
            {labels.admin.moneda}{" "}
            <span className="obligatorio" aria-hidden="true">
              *
            </span>
          </span>
          <input name="moneda" defaultValue={configuracion.moneda} maxLength={3} required />
        </label>
        <label className="campo">
          <span className="etiqueta">
            {labels.admin.locale}{" "}
            <span className="obligatorio" aria-hidden="true">
              *
            </span>
          </span>
          <input name="locale" defaultValue={configuracion.locale} required />
        </label>
        <label className="casilla">
          <input name="resenas" type="checkbox" defaultChecked={configuracion.resenasActivas} />
          {labels.admin.resenas}
        </label>
      </div>

      <div className="subseccion" hidden={!visible("negocio")}>
        <h3>{labels.admin.secNegocio}</h3>
        <label className="campo">
          <span className="etiqueta">
            {labels.admin.negocioNombre}{" "}
            <span className="obligatorio" aria-hidden="true">
              *
            </span>
          </span>
          <input name="negocioNombre" defaultValue={configuracion.negocio.nombre} required />
        </label>
        <label className="campo">
          {labels.admin.negocioCiudad}
          <input name="negocioCiudad" defaultValue={configuracion.negocio.ciudad} />
        </label>
        <label className="campo">
          {labels.admin.negocioCorreo}
          <input name="negocioCorreo" type="email" defaultValue={configuracion.negocio.correo} />
        </label>
        <label className="campo">
          {labels.admin.negocioTelefono}
          <input name="negocioTelefono" defaultValue={configuracion.negocio.telefono} />
        </label>
        <label className="campo">
          {labels.admin.redes}
          <textarea name="redes" rows={3} defaultValue={configuracion.negocio.redes.join("\n")} />
        </label>
      </div>

      <div className="subseccion" hidden={!visible("legal")}>
        <h3>{labels.admin.secLegal}</h3>
        <label className="campo">
          {labels.admin.legalTerminos}
          <textarea
            name="legalTerminos"
            rows={6}
            maxLength={50000}
            defaultValue={configuracion.legal.terminos}
          />
          <span className="ayuda">{labels.admin.legalAyuda}</span>
        </label>
        <label className="campo">
          {labels.admin.legalPrivacidad}
          <textarea
            name="legalPrivacidad"
            rows={6}
            maxLength={50000}
            defaultValue={configuracion.legal.privacidad}
          />
          <span className="ayuda">{labels.admin.legalAyuda}</span>
        </label>
      </div>

      <div className="subseccion" hidden={!visible("faqs")}>
        <h3>{labels.admin.faqs}</h3>
        <div className="campo">
          <span>{labels.admin.faqs}</span>
          <div className="faqs">
            {faqsFilas.map((faq) => (
              <div key={faq.id} className="faq-fila">
                <input
                  placeholder={labels.admin.pregunta}
                  value={faq.pregunta}
                  required
                  onChange={(evento) =>
                    setFaqsFilas((actual) =>
                      actual.map((otra) =>
                        otra.id === faq.id
                          ? { ...otra, pregunta: evento.currentTarget.value }
                          : otra,
                      ),
                    )
                  }
                />
                <textarea
                  rows={2}
                  placeholder={labels.admin.respuesta}
                  value={faq.respuesta}
                  required
                  onChange={(evento) =>
                    setFaqsFilas((actual) =>
                      actual.map((otra) =>
                        otra.id === faq.id
                          ? { ...otra, respuesta: evento.currentTarget.value }
                          : otra,
                      ),
                    )
                  }
                />
                <button
                  type="button"
                  className="enlace"
                  onClick={() =>
                    setFaqsFilas((actual) => actual.filter((otra) => otra.id !== faq.id))
                  }
                >
                  {labels.admin.quitar}
                </button>
              </div>
            ))}
          </div>
          <button className="btn" type="button" onClick={agregarFaq}>
            {labels.admin.agregarFaq}
          </button>
        </div>
      </div>

      <div className="subseccion" hidden={!visible("avanzado")}>
        <h3>{labels.admin.secAvanzado}</h3>
        <label className="campo">
          {labels.admin.cssAdicional}
          <textarea
            name="cssAdicional"
            rows={8}
            maxLength={20000}
            defaultValue={configuracion.cssAdicional}
          />
          <span className="ayuda">{labels.admin.cssAyuda}</span>
        </label>
      </div>

      <div className="acciones">
        <button className="btn btn-primario" type="submit">
          {labels.admin.guardarConfiguracion}
        </button>
      </div>
    </form>
  );
}
