import { z } from "zod";

/** Product editor payload, validated identically in the form and on the server. */
export const productInputSchema = z
  .object({
    id: z.number().int().positive().optional(),
    name: z.string().trim().min(1, "Escribe el nombre").max(160),
    slug: z.string().trim().max(160).optional(),
    description: z.string().trim().max(5000),
    priceCents: z.number().int().positive("El precio debe ser mayor que 0"),
    compareAtCents: z.number().int().positive().nullable(),
    categoryId: z.number().int().positive("Elige una categoría"),
    ageGroupId: z.number().int().positive("Elige una edad"),
    isActive: z.boolean(),
    isFeatured: z.boolean(),
    isNew: z.boolean(),
    images: z
      .array(
        z.object({
          url: z.string().min(1).max(500),
          key: z.string().max(300).nullable().optional(),
          alt: z.string().max(200),
        }),
      )
      .max(10),
    sizes: z
      .array(z.object({ label: z.string().trim().min(1).max(40), soldOut: z.boolean() }))
      .min(1, "Agrega al menos una talla")
      .refine(
        (s) => new Set(s.map((x) => x.label.toLowerCase())).size === s.length,
        "Las tallas no pueden repetirse",
      ),
  })
  .refine((p) => p.compareAtCents === null || p.compareAtCents > p.priceCents, {
    path: ["compareAtCents"],
    message: "El precio anterior debe ser mayor que el precio actual",
  });

export type ProductInput = z.input<typeof productInputSchema>;

export const taxonInputSchema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(1, "Escribe el nombre").max(120),
  slug: z.string().trim().max(120).optional(),
  imageUrl: z.string().max(500).nullable(),
  imageKey: z.string().max(300).nullable(),
  active: z.boolean(),
});
export type TaxonInput = z.input<typeof taxonInputSchema>;

export const pageInputSchema = z.object({
  id: z.number().int().positive().optional(),
  slug: z.string().trim().max(120).optional(),
  title: z.string().trim().min(1, "Escribe el título").max(200),
  body: z.string().max(50_000),
  imageUrl: z.string().max(500).nullable(),
  visible: z.boolean(),
  seoTitle: z.string().max(200).nullable(),
  seoDescription: z.string().max(300).nullable(),
});
export type PageInput = z.input<typeof pageInputSchema>;

export const reviewInputSchema = z.object({
  id: z.number().int().positive().optional(),
  quote: z.string().trim().min(1, "Escribe la reseña").max(1000),
  author: z.string().trim().min(1, "Escribe el nombre").max(120),
  role: z.string().trim().max(120),
  active: z.boolean(),
});
export type ReviewInput = z.input<typeof reviewInputSchema>;

const url = z.union([
  z.literal(""),
  z
    .string()
    .trim()
    .max(500)
    .regex(/^https?:\/\/\S+$/, "Debe empezar con https://"),
]);
export const settingsInputSchema = z.object({
  storeName: z.string().trim().min(1, "Escribe el nombre de la tienda").max(120),
  logoUrl: z.string().max(500).nullable(),
  whatsappNumber: z.union([
    z.literal(""),
    z
      .string()
      .regex(/^58\d{10}$/, "Número venezolano con código de país, por ejemplo 584141234567"),
  ]),
  contactPhone: z.string().trim().max(40),
  contactEmail: z.union([z.literal(""), z.string().trim().email("Correo inválido").max(255)]),
  address: z.string().trim().max(255),
  instagramUrl: url,
  instagramHandle: z.string().trim().max(80),
  facebookUrl: url,
  tiktokUrl: url,
  orderMessageIntro: z.string().trim().max(500),
});
export type SettingsInput = z.input<typeof settingsInputSchema>;

export const adminInputSchema = z.object({
  email: z.string().trim().toLowerCase().email("Correo inválido").max(255),
  name: z.string().trim().min(1, "Escribe el nombre").max(120),
  password: z.string().min(10, "Mínimo 10 caracteres").max(200),
});
export type AdminInput = z.input<typeof adminInputSchema>;

export const deliveryMethodInputSchema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(1, "Escribe el nombre").max(120),
  description: z.string().trim().max(500),
  costCents: z.number().int().min(0).nullable(),
  asksLocation: z.boolean(),
  asksAddress: z.boolean(),
  asksIdNumber: z.boolean(),
  asksAgencyOffice: z.boolean(),
  active: z.boolean(),
});
export type DeliveryMethodInput = z.input<typeof deliveryMethodInputSchema>;

export const paymentMethodInputSchema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(1, "Escribe el nombre").max(120),
  instructions: z.string().trim().max(2000),
  active: z.boolean(),
});
export type PaymentMethodInput = z.input<typeof paymentMethodInputSchema>;
