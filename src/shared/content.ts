import { z } from "zod";

/** An uploaded image. `key` is the storage key (absent for external URLs). */
export const imageSchema = z.object({
  url: z.string().max(500),
  key: z.string().max(300).optional(),
});
export type ImageRef = z.infer<typeof imageSchema>;

const text = (max: number) => z.string().trim().max(max);
const required = (max: number) => z.string().trim().min(1, "Requerido").max(max);
const link = z.object({ label: required(60), href: required(500) });
const visible = z.boolean();

export const TRUST_ICONS = ["truck", "shield", "return", "support", "heart", "star"] as const;

export const contentSchemas = {
  "home.hero": z.object({
    visible,
    eyebrow: text(80),
    title: required(120),
    subtitle: text(300),
    image: imageSchema,
    primaryCta: link,
    secondaryCta: link,
  }),
  "home.intro": z.object({ visible, title: required(120), body: text(1000) }),
  "home.ages_section": z.object({ visible }),
  "home.categories_section": z.object({ visible, title: required(120), subtitle: text(300) }),
  "home.offer": z.object({
    visible,
    eyebrow: text(80),
    title: required(120),
    image: imageSchema,
    bullets: z.array(z.object({ title: required(80), text: text(300) })).max(6),
    cta: link,
  }),
  "home.featured": z.object({ visible, title: required(120) }),
  "home.brands": z.object({ visible, names: z.array(required(40)).max(12) }),
  "home.trust_badges": z.object({
    visible,
    items: z
      .array(z.object({ icon: z.enum(TRUST_ICONS), title: required(60), text: text(120) }))
      .max(6),
  }),
  "home.newsletter": z.object({
    visible,
    title: required(120),
    text: text(300),
    successText: required(200),
  }),
  "home.instagram": z.object({
    visible,
    title: required(120),
    subtitle: text(300),
    images: z.array(imageSchema).max(6),
  }),
  footer: z.object({
    tagline: text(300),
    columns: z.array(z.object({ title: required(60), links: z.array(link).max(8) })).max(4),
    copyright: text(200),
  }),
  seo: z.object({ title: required(120), description: text(300) }),
  "shop.header": z.object({ title: required(120), subtitle: text(300) }),
  "cart.header": z.object({ title: required(120), subtitle: text(300) }),
  order_confirmation: z.object({ title: required(120), body: text(1000) }),
} as const;

export type ContentKey = keyof typeof contentSchemas;
export type ContentValue<K extends ContentKey> = z.infer<(typeof contentSchemas)[K]>;
export type ContentMap = { [K in ContentKey]: ContentValue<K> };
export const CONTENT_KEYS = Object.keys(contentSchemas) as ContentKey[];

const noImage: ImageRef = { url: "" };

/** Starting content: today's storefront copy, in Spanish. Images are filled in by the seed script. */
export const defaultContent: ContentMap = {
  "home.hero": {
    visible: true,
    eyebrow: "Nueva colección de temporada",
    title: "¡Elige la ropa perfecta!",
    subtitle:
      "Conjuntos suaves y alegres de algodón orgánico, delicados con la piel de los más pequeños y listos para cada aventura.",
    image: noImage,
    primaryCta: { label: "Comprar ahora", href: "/tienda" },
    secondaryCta: { label: "Nuestra historia", href: "/nosotros" },
  },
  "home.intro": {
    visible: true,
    title: "Pequeñas grandes aventuras",
    body: "Diseñamos ropa que deja a los niños ser niños. Cada prenda está hecha con telas suaves y transpirables, probada para la comodidad y pensada para durar entre gateos, saltos y lavadas, para que puedas heredarla con cariño.",
  },
  "home.ages_section": { visible: true },
  "home.categories_section": {
    visible: true,
    title: "Categorías",
    subtitle:
      "Todo lo que tu peque necesita, desde los primeros bodies hasta los abrigos de invierno.",
  },
  "home.offer": {
    visible: true,
    eyebrow: "Por qué nos eligen",
    title: "Lo que ofrecemos",
    image: noImage,
    bullets: [
      { title: "Telas orgánicas", text: "Algodón certificado, suave con la piel sensible." },
      {
        title: "Diseño pensado",
        text: "Broches, elasticidad y cortes cómodos para cambiar fácil.",
      },
      {
        title: "Hecha para durar",
        text: "Prendas resistentes que puedes heredar al próximo peque.",
      },
    ],
    cta: { label: "Conócenos", href: "/nosotros" },
  },
  "home.featured": { visible: true, title: "Productos destacados" },
  "home.brands": {
    visible: true,
    names: ["Little Lamb", "Bubbly", "Cotton Cloud", "Tiny Toes", "Hoppy", "Wee Bee"],
  },
  "home.trust_badges": {
    visible: true,
    items: [
      { icon: "truck", title: "Envíos a todo el país", text: "MRW, Zoom y Tealca" },
      { icon: "shield", title: "Compra segura", text: "Confirmamos tu pedido por WhatsApp" },
      { icon: "return", title: "Cambios fáciles", text: "Si la talla no queda, te ayudamos" },
      { icon: "support", title: "Atención personal", text: "Te respondemos todos los días" },
    ],
  },
  "home.newsletter": {
    visible: false,
    title: "Novedades",
    text: "Recibe primero las nuevas colecciones y ofertas.",
    successText: "¡Gracias por suscribirte! 💌",
  },
  "home.instagram": {
    visible: true,
    title: "Síguenos en Instagram",
    subtitle: "Mira cómo lucen nuestras prendas en peques reales.",
    images: [],
  },
  footer: {
    tagline: "Ropa suave y alegre para bebés y niños.",
    columns: [
      {
        title: "Tienda",
        links: [
          { label: "Todos los productos", href: "/tienda" },
          { label: "Ofertas", href: "/tienda?tab=sale" },
        ],
      },
      {
        title: "Ayuda",
        links: [
          { label: "Envíos", href: "/p/envios" },
          { label: "Cambios y devoluciones", href: "/p/devoluciones" },
          { label: "Guía de tallas", href: "/p/guia-de-tallas" },
          { label: "Preguntas frecuentes", href: "/p/preguntas-frecuentes" },
        ],
      },
      {
        title: "Nosotros",
        links: [
          { label: "Nuestra historia", href: "/nosotros" },
          { label: "Contacto", href: "/contacto" },
        ],
      },
    ],
    copyright: "© 2026 Kidloo. Hecho con amor para los más pequeños.",
  },
  seo: {
    title: "Kidloo — Ropa para bebés y niños",
    description: "Ropa suave y alegre para bebés y niños. Pide fácil por WhatsApp.",
  },
  "shop.header": { title: "Tienda", subtitle: "" },
  "cart.header": { title: "Tu carrito", subtitle: "" },
  order_confirmation: {
    title: "¡Gracias por tu pedido! 🎉",
    body: "Te enviamos a WhatsApp para confirmar tu pedido. Si no se abrió, usa el botón de abajo.",
  },
};
