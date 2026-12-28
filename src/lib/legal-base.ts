// Textos legales por defecto para una tienda en Colombia. Se usan cuando el administrador
// no escribe un texto propio. Son una base general: deben revisarse con un abogado antes de publicarlos.
import type { Negocio } from "./configuracion";

type DatosLegales = {
  readonly nombre: string;
  readonly ciudad: string;
  readonly correo: string;
  readonly telefono: string;
};

const datos = (negocio: Negocio): DatosLegales => ({
  nombre: negocio.nombre,
  ciudad: negocio.ciudad || "Colombia",
  correo: negocio.correo || "el correo de contacto indicado en la tienda",
  telefono: negocio.telefono || "el teléfono de contacto indicado en la tienda",
});

// Párrafos separados por línea en blanco, el mismo formato que el campo del administrador.
const unir = (parrafos: readonly string[]): string => parrafos.join("\n\n");

export function terminosPorDefecto(negocio: Negocio): string {
  const { nombre, ciudad, correo, telefono } = datos(negocio);
  return unir([
    `Estos términos regulan el uso de la tienda en línea de ${nombre} (en adelante, "la tienda") y la compra de productos a través de ella. Al navegar, registrarse o comprar, el usuario acepta estos términos.`,
    `1. Responsable. ${nombre}, ${ciudad}. Contacto: ${correo}; teléfono ${telefono}.`,
    "2. Productos y precios. Los productos se muestran con sus características, fotografías y precio en pesos colombianos (COP). Las imágenes son ilustrativas; pueden existir diferencias menores de color o tamaño. El precio final es el que aparece en el carrito antes de pagar.",
    "3. Disponibilidad. Las cantidades disponibles se actualizan con la venta. Si un producto se agota después de un pedido, la tienda informará al cliente y ofrecerá reembolso del valor pagado o un producto equivalente, con su aceptación.",
    "4. Pedidos y pago. El pedido queda registrado al seleccionar el botón de pago. Se confirma cuando el pago es aprobado por la pasarela de pagos. Los pagos se procesan con Wompi; la tienda no almacena datos de tarjetas ni de cuentas bancarias.",
    "5. Envíos y entrega. Los costos, los plazos y las zonas de entrega se informan antes de finalizar la compra o se acuerdan con el cliente por el canal de contacto. El cliente debe suministrar una dirección y un teléfono correctos.",
    "6. Derecho de retracto y devoluciones. Conforme a la Ley 1480 de 2011 (Estatuto del Consumidor), en las compras a distancia el consumidor puede retractarse dentro de los cinco (5) días hábiles siguientes a la entrega del producto, sin necesidad de justificación, siempre que devuelva el producto en las mismas condiciones. No aplica a los productos personalizados o hechos a la medida, ni a los perecederos, ni a los demás casos que exceptúe la ley. Los gastos de devolución corren por cuenta del cliente, salvo que el producto llegue defectuoso o no corresponda al pedido.",
    "7. Garantía. Los productos cuentan con la garantía legal establecida en el Estatuto del Consumidor. Para hacerla efectiva, el cliente debe contactar a la tienda por el canal indicado en este documento.",
    "8. Uso de la tienda. El usuario se compromete a usar la tienda de buena fe, a suministrar información veraz y a no alterar, copiar o utilizar de forma indebida los contenidos, imágenes o marcas que aparecen en ella.",
    "9. Propiedad intelectual. Los textos, fotografías, logotipos y diseño de la tienda pertenecen a la tienda o se usan con autorización de sus titulares. Queda prohibida su reproducción sin permiso escrito.",
    "10. Limitación de responsabilidad. La tienda responde por los productos y servicios en los términos de la ley. No responde por interrupciones del servicio de terceros, como redes de internet o pasarelas de pago, ni por fallas causadas por el usuario.",
    "11. Protección de datos. El tratamiento de datos personales se rige por la política de privacidad publicada en la tienda.",
    "12. Ley aplicable. Estos términos se rigen por las leyes de la República de Colombia. Para quejas sobre protección al consumidor, el usuario puede acudir a la Superintendencia de Industria y Comercio (SIC).",
    "13. Modificaciones. La tienda puede actualizar estos términos. La versión vigente es la publicada en este sitio al momento de la compra.",
  ]);
}

export function privacidadPorDefecto(negocio: Negocio): string {
  const { nombre, ciudad, correo, telefono } = datos(negocio);
  return unir([
    `Esta política describe cómo ${nombre} (en adelante, "la tienda") recolecta, usa y protege los datos personales de sus clientes y visitantes, en cumplimiento de la Ley 1581 de 2012, el Decreto 1377 de 2013 y el Decreto 1074 de 2015 (régimen de protección de datos personales en Colombia).`,
    `1. Responsable del tratamiento. ${nombre}, ${ciudad}. Contacto: ${correo}; teléfono ${telefono}.`,
    "2. Datos que recolectamos. Nombre, correo electrónico, teléfono, dirección de entrega, historial de pedidos y, cuando el usuario lo autoriza, la información de su cuenta. También se registran datos técnicos básicos de navegación necesarios para el funcionamiento del sitio.",
    "3. Finalidades. Usamos los datos para gestionar pedidos, pagos, envíos y devoluciones; atender consultas y reclamos; enviar comunicaciones sobre el estado de los pedidos; cumplir obligaciones legales, contables y tributarias; y, solo si el titular lo autoriza, enviar novedades y promociones.",
    "4. Pagos. Los datos de tarjetas, cuentas y medios de pago se ingresan y procesan directamente en la pasarela de pagos Wompi. La tienda no los almacena.",
    "5. Terceros. Compartimos datos únicamente con proveedores que los necesitan para prestar el servicio: alojamiento y base de datos del sitio, pasarela de pagos y transportadoras. Estos proveedores pueden estar ubicados fuera de Colombia y deben cumplir las mismas obligaciones de confidencialidad y seguridad. No vendemos datos personales.",
    "6. Autorización. Al crear una cuenta, realizar una compra o enviar un formulario, el titular autoriza el tratamiento de sus datos para las finalidades descritas. La autorización puede revocarse en cualquier momento, salvo cuando el dato sea necesario para cumplir un contrato o una obligación legal.",
    "7. Derechos del titular. Conforme al artículo 8 de la Ley 1581 de 2012, el titular puede conocer, actualizar, rectificar y suprimir sus datos, revocar su autorización y consultar el uso que se les ha dado. Para ejercer estos derechos, escribir a " +
      correo +
      " indicando nombre, correo registrado y la solicitud. La tienda responderá dentro de los plazos de la ley.",
    "8. Quejas. Si el titular considera que la tienda vulneró sus derechos, puede presentar una queja ante la Superintendencia de Industria y Comercio (SIC), después de agotar el trámite con la tienda.",
    "9. Seguridad. Aplicamos medidas técnicas y administrativas razonables para proteger los datos: acceso restringido por roles, conexiones cifradas (HTTPS) y copias de respaldo. Ningún sistema es completamente seguro; si ocurre un incidente que afecte a los titulares, se les informará según la ley.",
    "10. Cookies y almacenamiento local. El sitio guarda en el navegador información necesaria para su funcionamiento, como el carrito de compras, la sesión del usuario y la preferencia de tema visual. Estos datos pueden borrarse desde la configuración del navegador, aunque el sitio podría dejar de funcionar correctamente.",
    "11. Menores de edad. La tienda no recolecta intencionalmente datos de menores de edad. Las compras de productos para niños deben ser realizadas por un adulto responsable, quien es el titular de los datos entregados.",
    "12. Conservación. Los datos se conservan mientras sea necesario para las finalidades descritas y para cumplir las obligaciones legales, contables y tributarias aplicables. Después, se suprimen o se anonimizan.",
    "13. Vigencia. Esta política rige desde su publicación en el sitio y puede actualizarse. Cualquier cambio sustancial se comunicará a los titulares por los canales de contacto disponibles.",
  ]);
}

// Texto que se muestra: el personalizado por el administrador o, si está vacío, el texto por defecto.
export function textoLegal(
  tipo: "terminos" | "privacidad",
  negocio: Negocio,
  personalizado: string,
): string {
  if (personalizado.trim()) return personalizado;
  return tipo === "terminos" ? terminosPorDefecto(negocio) : privacidadPorDefecto(negocio);
}
