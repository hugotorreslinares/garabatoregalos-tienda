import type { Configuracion } from "./configuracion";
import { formatearPrecio } from "./formato";
import { srcsetImagen } from "./imagenes";
import { estaAgotado, type Producto } from "./productos";

export type TarjetaCatalogo = {
  readonly slug: string;
  readonly nombre: string;
  readonly precio: number;
  readonly precioTexto: string;
  readonly imagen: string;
  readonly alt: string;
  readonly srcset: string | undefined;
  readonly agotado: boolean;
};

// Datos ya formateados en servidor: la isla de React no necesita importar lógica de servidor.
export function tarjetasCatalogo(
  productos: readonly Producto[],
  configuracion: Configuracion,
): TarjetaCatalogo[] {
  return productos.map((producto) => ({
    slug: producto.slug,
    nombre: producto.nombre,
    precio: producto.precio,
    precioTexto: formatearPrecio(producto.precio, configuracion),
    imagen: producto.imagenes[0],
    alt: producto.imagenesAlt[0] ?? producto.nombre,
    srcset: srcsetImagen(producto.imagenes[0]),
    agotado: estaAgotado(producto),
  }));
}
