// Vista de producto que necesita el carrito: sin Supabase, para poder usarla en el navegador.
export type ProductoCarrito = {
  readonly id: number;
  readonly slug: string;
  readonly nombre: string;
  readonly precio: number;
  readonly stock: number | null;
  readonly variantes: readonly { readonly nombre: string; readonly stock: number | null }[];
  readonly imagenes: readonly string[];
  readonly imagenesAlt: readonly string[];
};

// Stock de la línea: el de la variante elegida o el del producto. null = sin control de inventario.
export function stockDeLinea(
  producto: Pick<ProductoCarrito, "stock" | "variantes">,
  variante: string,
): number | null {
  if (variante === "") return producto.stock;
  return producto.variantes.find((item) => item.nombre === variante)?.stock ?? null;
}
