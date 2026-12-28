import type { Configuracion } from "./configuracion";
import type { Producto } from "./productos";
import type { Resena } from "./resenas";

const CONTEXTO = "https://schema.org";

// Evita que el JSON cierre la etiqueta <script> donde se incrusta.
export function serializarJson(valor: unknown): string {
  return JSON.stringify(valor).replaceAll("<", "\\u003c");
}

function sinVacios(objeto: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(objeto).filter(([, valor]) => {
      if (valor === undefined || valor === "") return false;
      return !(Array.isArray(valor) && valor.length === 0);
    }),
  );
}

export function organizacionJsonLd(config: Configuracion, base: URL): object {
  const { negocio } = config;
  return sinVacios({
    "@context": CONTEXTO,
    "@type": "Organization",
    name: negocio.nombre,
    url: base.origin,
    email: negocio.correo,
    telephone: negocio.telefono,
    address: negocio.ciudad
      ? { "@type": "PostalAddress", addressLocality: negocio.ciudad }
      : undefined,
    sameAs: negocio.redes,
  });
}

export function webSiteJsonLd(config: Configuracion, base: URL): object {
  return {
    "@context": CONTEXTO,
    "@type": "WebSite",
    name: config.negocio.nombre,
    url: base.origin,
  };
}

export function listaProductosJsonLd(productos: readonly Producto[], base: URL): object {
  return {
    "@context": CONTEXTO,
    "@type": "ItemList",
    itemListElement: productos.map((producto, indice) => ({
      "@type": "ListItem",
      position: indice + 1,
      url: new URL(`/producto/${producto.slug}`, base).toString(),
      name: producto.nombre,
    })),
  };
}

export function productoJsonLd(
  producto: Producto,
  config: Configuracion,
  url: string,
  resenas: readonly Resena[],
): object {
  const agregada =
    resenas.length > 0
      ? {
          "@type": "AggregateRating",
          ratingValue: Number(
            (
              resenas.reduce((suma, resena) => suma + resena.calificacion, 0) / resenas.length
            ).toFixed(1),
          ),
          reviewCount: resenas.length,
        }
      : undefined;

  return sinVacios({
    "@context": CONTEXTO,
    "@type": "Product",
    name: producto.nombre,
    description: producto.descripcionSeo,
    image: producto.imagenes,
    sku: producto.sku ?? undefined,
    url,
    brand: { "@type": "Brand", name: config.negocio.nombre },
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: config.moneda,
      price: Number(producto.precio.toFixed(2)),
      availability:
        producto.disponibilidad === "agotado"
          ? "https://schema.org/OutOfStock"
          : "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition",
    },
    aggregateRating: agregada,
  });
}

export function breadcrumbJsonLd(elementos: readonly { nombre: string; url: string }[]): object {
  return {
    "@context": CONTEXTO,
    "@type": "BreadcrumbList",
    itemListElement: elementos.map((elemento, indice) => ({
      "@type": "ListItem",
      position: indice + 1,
      name: elemento.nombre,
      item: elemento.url,
    })),
  };
}

export function faqJsonLd(faqs: readonly { pregunta: string; respuesta: string }[]): object {
  return {
    "@context": CONTEXTO,
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.pregunta,
      acceptedAnswer: { "@type": "Answer", text: faq.respuesta },
    })),
  };
}
