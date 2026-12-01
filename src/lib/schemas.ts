/**
 * Front matter schemas, one per content collection. Front matter is hand-written YAML, so every field is validated and
 * normalized here: a typo fails the build with a message naming the file and field, instead of silently leaving a
 * card empty. Error messages are in Portuguese because content editors read them.
 *
 * Plain Zod with no Astro imports, so the mural scripts (plain Node) and the tests share these schemas.
 */
import { z } from "zod";

const text = z
  .string()
  .nullish()
  .transform((value) => (value ?? "").trim());

/** Normalizes hand-typed dates such as "2027-11-1" so they sort and compare as ISO strings. */
export function isoDate(value: unknown): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  const date = value == null ? "" : String(value).trim();
  const [, year, month, day] = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(date) ?? [];
  return year && month && day
    ? `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`
    : date;
}

// YAML reads an unquoted date as a Date, a quoted one as a string; both are accepted.
const optionalDate = z
  .union([z.string(), z.date()])
  .nullish()
  .transform(isoDate)
  .refine((date) => date === "" || /^\d{4}-\d{2}-\d{2}$/.test(date), {
    message: 'Use uma data no formato "AAAA-MM-DD" ou deixe vazio.',
  });

const requiredDate = optionalDate.refine((date) => date !== "", {
  message: 'Informe a data no formato "AAAA-MM-DD".',
});

/** A link that leaves the site: empty (no link) or an absolute http(s) URL, so a typo never becomes a relative link. */
const externalUrl = text.refine(
  (url) => url === "" || /^https?:\/\//i.test(url),
  {
    message:
      'Use um endereço completo começando com "https://" ou deixe vazio.',
  },
);

/** Like `externalUrl`, but also allows e-mail links. */
const contactUrl = text.refine(
  (url) => url === "" || /^(https?:\/\/|mailto:)/i.test(url),
  {
    message:
      'Use um endereço começando com "https://" ou "mailto:", ou deixe vazio.',
  },
);

/** An image in `public/` (starting with "/") or an external one. */
const image = text.refine(
  (src) => src === "" || src.startsWith("/") || /^https?:\/\//i.test(src),
  {
    message:
      'Use um caminho em public/ começando com "/" (ex.: "/images/eventos/foto.png"), um endereço "https://" ou deixe vazio.',
  },
);

const strings = z
  .array(z.union([z.string(), z.number()]).nullable())
  .nullish()
  .transform((values) =>
    (values ?? []).map((value) => String(value ?? "").trim()).filter(Boolean),
  );

const title = z.string().trim().min(1, "Informe o título.");

const link = z.object({ label: text, url: contactUrl });

/** Every collection can hold a file back with `published: false` or `draft: true`. */
const publication = {
  published: z.boolean().default(true),
  draft: z.boolean().default(false),
};

// Event times are typed by hand ("9:00", "09:00h", "08h às 18h"); rewrite every time in them as HH:MM.
export const clockTime = (value: string): string =>
  value.replace(
    /\b(\d{1,2})\s*(?::|h)\s*(\d{2})?\s*h?\b/gi,
    (_, h: string, m?: string) => `${h.padStart(2, "0")}:${m ?? "00"}`,
  );

export const eventoSchema = z.object({
  ...publication,
  title,
  date: requiredDate,
  time: text.transform(clockTime),
  location: text,
  category: text,
  organizer: text,
  image,
  url: externalUrl,
  /** "past" or "upcoming" overrides the date; empty lets the date decide. */
  status: z
    .enum(["", "upcoming", "past"], {
      message: 'Use "upcoming", "past" ou deixe vazio.',
    })
    .nullish()
    .transform((status) => status ?? ""),
});

export const projetoSchema = z.object({
  ...publication,
  title,
  author: text,
  description: text,
  image,
  url: externalUrl,
  featured: z.boolean().default(false),
  month_project: z.boolean().default(false),
});

export const ACERVO_CATEGORIAS = [
  "Introdução à Computação",
  "Algoritmos e Estruturas de Dados",
  "Desenvolvimento Web",
  "Inteligência Artificial",
  "Redes de Computadores",
  "Cibersegurança",
  "Sistemas Operacionais",
  "Matemática e Computação",
  "Computação Geral",
] as const;

export const recursoSchema = z.object({
  ...publication,
  title,
  type: text,
  category: z.enum(ACERVO_CATEGORIAS, {
    message: `Use uma destas categorias: ${ACERVO_CATEGORIAS.join(", ")}.`,
  }),
  description: text,
  url: externalUrl,
  image,
});

export const manualSchema = z.object({
  ...publication,
  title,
  description: text,
  category: text.transform((category) => category || "Geral"),
  updated: optionalDate,
  related: z.array(link).default([]),
});

export const avisoSchema = z.object({
  ...publication,
  title,
  date: requiredDate,
  important: z.boolean().default(false),
});

export const produtoSchema = z.object({
  ...publication,
  title,
  price: text,
  images: z.array(image).default([]),
  sizes: strings,
  availability: text,
  whatsapp: text,
});

export const gestaoSchema = z.object({
  demo: z.boolean().default(false),
  intro: text,
  photo: image,
  members: z
    .array(
      z.object({
        name: title,
        role: text,
        bio: text,
        photo: image,
        highlight: z.boolean().default(false),
        links: z
          .array(link)
          .nullish()
          .transform((links) => links ?? []),
      }),
    )
    .default([]),
});

export const siteSchema = z.object({
  whatsapp: text,
  vote_url: externalUrl,
  instagram: externalUrl,
  email: contactUrl,
  gestao_periodo: text,
});

export const noticiaSchema = z.object({
  ...publication,
  title,
  description: text,
  date: requiredDate,
  updated: optionalDate,
  category: text.transform((category) => category || "Notícias"),
  author: text,
  image,
  source_url: externalUrl,
});

export const OPORTUNIDADE_STATUS = [
  "",
  "aberta",
  "encerrada",
  "cancelada",
  "fechada",
  "sem_prazo",
  "consulta",
] as const;

export const oportunidadeSchema = z.object({
  ...publication,
  title,
  description: text,
  category: text.transform((category) => category || "Outras"),
  organization: text,
  date: optionalDate,
  deadline: optionalDate,
  status: text
    .transform((status) => status.toLowerCase())
    .pipe(
      z.enum(OPORTUNIDADE_STATUS, {
        message: `Use um destes status: ${OPORTUNIDADE_STATUS.filter(Boolean).join(", ")}, ou deixe vazio.`,
      }),
    ),
  url: externalUrl,
  tags: strings,
});

export const paginaAcademicaSchema = z.object({
  ...publication,
  title,
  description: text,
  category: text.transform((category) => category || "Vida Acadêmica"),
  updated: optionalDate,
  source_url: externalUrl,
});

/** An approved mural contribution, written by `scripts/mural-approve.ts`; position and size are in board units. */
export const contribuicaoSchema = z.object({
  name: title,
  /** Year the author entered the course. */
  turma: z.string().regex(/^\d{4}$/),
  image: z.string().startsWith("/images/mural/"),
  x: z.number(),
  y: z.number(),
  width: z.number().positive(),
  height: z.number().positive(),
  date: requiredDate,
  /** Code from the Netlify notification email; with `submission`, it lets a moderator remove the contribution later. */
  code: z.string(),
  /** Netlify submission ID. */
  submission: z.string(),
});

export type Evento = z.infer<typeof eventoSchema>;
export type Projeto = z.infer<typeof projetoSchema>;
export type Recurso = z.infer<typeof recursoSchema>;
export type Manual = z.infer<typeof manualSchema>;
export type Aviso = z.infer<typeof avisoSchema>;
export type Produto = z.infer<typeof produtoSchema>;
export type Integrante = z.infer<typeof gestaoSchema>["members"][number];
export type Site = z.infer<typeof siteSchema>;
export type Noticia = z.infer<typeof noticiaSchema>;
export type Oportunidade = z.infer<typeof oportunidadeSchema>;
export type PaginaAcademica = z.infer<typeof paginaAcademicaSchema>;
export type Contribuicao = z.infer<typeof contribuicaoSchema>;
