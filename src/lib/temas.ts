// Temas visuales del sitio. Cada tema (salvo 'base') es un archivo en public/temas/<clave>.css
// que se carga solo cuando el administrador lo elige, junto con sus fuentes de Google.
export type TemaVisual = {
  readonly clave: string;
  readonly etiqueta: string;
  readonly descripcion: string;
  readonly hojas: readonly string[];
};

export const TEMAS: readonly TemaVisual[] = [
  {
    clave: "base",
    etiqueta: "Básico (neutro)",
    descripcion: "Blanco y negro, sin adornos. Sirve para cualquier tipo de producto.",
    hojas: [],
  },
  {
    clave: "infantil",
    etiqueta: "Infantil",
    descripcion:
      "Colores vivos, letras gruesas y tarjetas redondeadas. Para ropa y juguetes de niños.",
    hojas: ["https://fonts.googleapis.com/css2?family=Fredoka:wght@400;600;700&display=swap"],
  },
  {
    clave: "hombre",
    etiqueta: "Hombre",
    descripcion: "Negro, arena y verde militar, tipografía condensada y cuadrícula densa.",
    hojas: [
      "https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600&family=Oswald:wght@400;500;600&display=swap",
    ],
  },
  {
    clave: "mujer",
    etiqueta: "Mujer",
    descripcion:
      "Rosa palo y ciruela, serif itálica e imágenes con arco. Para ropa y accesorios femeninos.",
    hojas: [
      "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400&family=Jost:wght@300;400&display=swap",
    ],
  },
];

export const CLAVES_TEMA: readonly string[] = TEMAS.map((tema) => tema.clave);

export const temaPorClave = (clave: string): TemaVisual =>
  TEMAS.find((tema) => tema.clave === clave) ?? TEMAS[0]!;
