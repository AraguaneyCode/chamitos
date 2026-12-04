/** Starting catalog: the original demo storefront, in Spanish. Image names refer to seed/images/*.jpg. */
export type SeedImage = "hero" | "age2" | "age4" | "p3" | "p6";

export const seedCategories = [
  { name: "Bodies", slug: "bodies" },
  { name: "Enterizos", slug: "enterizos" },
  { name: "Abrigos", slug: "abrigos" },
  { name: "Tejidos", slug: "tejidos" },
  { name: "Conjuntos", slug: "conjuntos" },
  { name: "Mantas", slug: "mantas" },
];

export const seedAgeGroups: { name: string; slug: string; image: SeedImage; sizes: string[] }[] = [
  { name: "0-6 meses", slug: "0-6-meses", image: "p6", sizes: ["0-3M", "3-6M"] },
  { name: "6-12 meses", slug: "6-12-meses", image: "p3", sizes: ["6-9M", "9-12M"] },
  { name: "1-3 años", slug: "1-3-anos", image: "hero", sizes: ["1-2A", "2-3A"] },
  { name: "3-5 años", slug: "3-5-anos", image: "age4", sizes: ["3-4A", "4-5A"] },
];

export const seedProducts: {
  slug: string;
  name: string;
  priceCents: number;
  compareAtCents?: number;
  category: string;
  age: string;
  image: SeedImage;
  isNew: boolean;
  description: string;
}[] = [
  {
    slug: "enterizo-osito-invierno",
    name: "Enterizo osito de invierno",
    priceCents: 4800,
    compareAtCents: 6000,
    category: "abrigos",
    age: "6-12-meses",
    image: "p3",
    isNew: false,
    description:
      "Enterizo con capucha y orejitas de oso, forro polar suave y broches fáciles de abrir.",
  },
  {
    slug: "manta-muselina-gorrito",
    name: "Manta de muselina y gorrito",
    priceCents: 3200,
    category: "mantas",
    age: "0-6-meses",
    image: "p6",
    isNew: false,
    description: "Manta de muselina de algodón orgánico, transpirable, con gorrito tejido a juego.",
  },
  {
    slug: "sueter-punto-menta",
    name: "Suéter de punto menta",
    priceCents: 3600,
    category: "tejidos",
    age: "1-3-anos",
    image: "age2",
    isNew: false,
    description: "Suéter grueso color menta, suave con la piel y abrigado para los días frescos.",
  },
  {
    slug: "vestido-jardinero-azul",
    name: "Vestido jardinero azul marino",
    priceCents: 4200,
    compareAtCents: 5000,
    category: "conjuntos",
    age: "3-5-anos",
    image: "age4",
    isNew: true,
    description:
      "Clásico jardinero azul marino con camisa blanca, perfecto para ocasiones especiales.",
  },
  {
    slug: "braga-jean-franela",
    name: "Braga de jean con franela",
    priceCents: 3900,
    category: "enterizos",
    age: "1-3-anos",
    image: "hero",
    isNew: true,
    description: "Braga de jean elástico con franela de rayas, hecha para gatear y jugar.",
  },
  {
    slug: "body-algodon",
    name: "Body de algodón",
    priceCents: 1800,
    category: "bodies",
    age: "0-6-meses",
    image: "p6",
    isNew: true,
    description: "Body de algodón orgánico para todos los días, con cuello cruzado.",
  },
  {
    slug: "sueter-capucha-osito",
    name: "Suéter con capucha osito",
    priceCents: 2900,
    category: "abrigos",
    age: "1-3-anos",
    image: "p3",
    isNew: true,
    description: "Suéter afelpado con orejitas, para aventuras en el parque.",
  },
  {
    slug: "cardigan-tejido",
    name: "Cárdigan tejido",
    priceCents: 3400,
    category: "tejidos",
    age: "6-12-meses",
    image: "age2",
    isNew: true,
    description: "Cárdigan tejido liviano con botones de madera.",
  },
];

export const seedReviews = [
  {
    quote:
      "La ropa más suave que hemos comprado. Mi hija vive con el suéter menta y sigue como nuevo después de meses.",
    author: "Emma R.",
    role: "Mamá de dos",
  },
  {
    quote:
      "Llegó rapidísimo, el empaque es precioso y el enterizo mantuvo calentito a nuestro bebé todo el invierno.",
    author: "Daniel P.",
    role: "Papá primerizo",
  },
  {
    quote:
      "Excelente calidad y las tallas son exactas. Ahora es mi tienda favorita para regalos de baby shower.",
    author: "Sofía M.",
    role: "Tía orgullosa",
  },
];

export const seedPages: { slug: string; title: string; body: string; image?: SeedImage }[] = [
  {
    slug: "nosotros",
    title: "Hecho por papás, para los más pequeños",
    image: "age2",
    body: "Kidloo nació en una mesa de cocina con un deseo simple: ropa tan suave y alegre como la infancia misma. Hoy diseñamos cada prenda con telas orgánicas, cierres fáciles y colores divertidos.\n\nTrabajamos con talleres pequeños y empacamos cada pedido con materiales reciclables, porque el mundo en el que crecen nuestros hijos también importa.",
  },
  {
    slug: "envios",
    title: "Envíos",
    body: "Enviamos a todo el país por **MRW**, **Zoom** y **Tealca**. En la ciudad también hacemos delivery, y puedes retirar tu pedido en la tienda.\n\nEl costo del envío se confirma por WhatsApp al procesar tu pedido.",
  },
  {
    slug: "devoluciones",
    title: "Cambios y devoluciones",
    body: "Si la talla no le queda, escríbenos por WhatsApp dentro de los 7 días después de recibir tu pedido y te ayudamos con el cambio. La prenda debe estar sin uso y con sus etiquetas.",
  },
  {
    slug: "guia-de-tallas",
    title: "Guía de tallas",
    body: "| Talla | Edad | Estatura |\n|---|---|---|\n| 0-3M | 0 a 3 meses | hasta 62 cm |\n| 3-6M | 3 a 6 meses | 62–68 cm |\n| 6-9M | 6 a 9 meses | 68–74 cm |\n| 9-12M | 9 a 12 meses | 74–80 cm |\n| 1-2A | 1 a 2 años | 80–92 cm |\n| 2-3A | 2 a 3 años | 92–98 cm |\n| 3-4A | 3 a 4 años | 98–104 cm |\n| 4-5A | 4 a 5 años | 104–110 cm |",
  },
  {
    slug: "preguntas-frecuentes",
    title: "Preguntas frecuentes",
    body: "**¿Cómo compro?** Agrega tus productos al carrito y envía tu pedido por WhatsApp. Ahí confirmamos el pago y la entrega.\n\n**¿Qué formas de pago aceptan?** Pago Móvil, Zelle y efectivo en dólares.\n\n**¿Hacen envíos?** Sí, a todo el país.",
  },
];

export const seedDeliveryMethods = [
  {
    name: "Retiro en tienda",
    description: "Retira tu pedido sin costo.",
    costCents: 0,
    asksLocation: false,
    asksAddress: false,
    asksIdNumber: false,
    asksAgencyOffice: false,
  },
  {
    name: "Delivery local",
    description: "Te lo llevamos a tu casa. El costo depende de la zona.",
    costCents: null,
    asksLocation: true,
    asksAddress: true,
    asksIdNumber: false,
    asksAgencyOffice: false,
  },
  {
    name: "Envío nacional (MRW / Zoom / Tealca)",
    description: "Enviamos a la oficina de tu preferencia. Pagas el envío al recibir.",
    costCents: null,
    asksLocation: true,
    asksAddress: false,
    asksIdNumber: true,
    asksAgencyOffice: true,
  },
];

export const seedPaymentMethods = [
  {
    name: "Pago Móvil",
    instructions:
      "Pago Móvil: Banco (por configurar) · Teléfono (por configurar) · C.I. (por configurar)",
  },
  { name: "Zelle", instructions: "Zelle: correo (por configurar)" },
  { name: "Efectivo USD", instructions: "Pago en efectivo al retirar o recibir tu pedido." },
];
