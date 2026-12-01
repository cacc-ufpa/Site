import type {
  ContentFile,
  Frontmatter,
  Heading,
} from "../../plugins/markdown-content";

/* Markdown files are discovered and parsed at build time; see plugins/markdown-content.ts. */
const raw = {
  eventos: import.meta.glob("/content/eventos/*.md", {
    query: "?content",
    import: "default",
    eager: true,
  }),
  projetos: import.meta.glob("/content/projetos/*.md", {
    query: "?content",
    import: "default",
    eager: true,
  }),
  acervo: import.meta.glob("/content/acervo/*.md", {
    query: "?content",
    import: "default",
    eager: true,
  }),
  manuais: import.meta.glob("/content/manuais/*.md", {
    query: "?content",
    import: "default",
    eager: true,
  }),
  avisos: import.meta.glob("/content/avisos/*.md", {
    query: "?content",
    import: "default",
    eager: true,
  }),
  lojinha: import.meta.glob("/content/lojinha/*.md", {
    query: "?content",
    import: "default",
    eager: true,
  }),
  gestao: import.meta.glob("/content/gestao/*.md", {
    query: "?content",
    import: "default",
    eager: true,
  }),
  site: import.meta.glob("/content/site.md", {
    query: "?content",
    import: "default",
    eager: true,
  }),
} as Record<string, Record<string, ContentFile>>;

function load<T>(
  kind: string,
  map: (data: Frontmatter, file: ContentFile, slug: string) => T,
): T[] {
  return Object.entries(raw[kind] ?? {}).map(([path, file]) => {
    const slug = path.split("/").pop()!.replace(/\.md$/, "");
    return map(file.data, file, slug);
  });
}

const str = (v: unknown) => (v == null ? "" : String(v));
const arr = <T = string>(v: unknown): T[] =>
  Array.isArray(v) ? (v as T[]) : [];
/** Keeps only absolute http(s) links, so a typo never becomes a relative or script URL. */
export const httpUrl = (v: unknown): string => {
  const url = str(v).trim();
  return /^https?:\/\//i.test(url) ? url : "";
};

// Event times are typed by hand ("9:00", "09:00h", "08h às 18h"); rewrite every time in them as HH:MM.
export const clockTime = (v: unknown): string =>
  str(v)
    .trim()
    .replace(
      /\b(\d{1,2})\s*(?::|h)\s*(\d{2})?\s*h?\b/gi,
      (_, h: string, m?: string) => `${h.padStart(2, "0")}:${m ?? "00"}`,
    );

export type Evento = {
  slug: string;
  title: string;
  date: string;
  time: string;
  location: string;
  category: string;
  organizer: string;
  image: string;
  url: string;
  /** "past" or "upcoming" overrides the date; anything else lets the date decide. */
  status: string;
  body: string;
};
export type Projeto = {
  slug: string;
  title: string;
  author: string;
  description: string;
  image: string;
  url: string;
  featured: boolean;
  month_project: boolean;
};
export type Recurso = {
  slug: string;
  title: string;
  type: string;
  category: string;
  description: string;
  url: string;
  image: string;
};
export type Manual = {
  slug: string;
  title: string;
  description: string;
  category: string;
  updated: string;
  related: { label: string; url: string }[];
  html: string;
  headings: Heading[];
};
export type Aviso = {
  slug: string;
  title: string;
  date: string;
  important: boolean;
  html: string;
};
export type Produto = {
  slug: string;
  title: string;
  price: string;
  images: string[];
  sizes: string[];
  availability: string;
  whatsapp: string;
  html: string;
};
export type Integrante = {
  name: string;
  role: string;
  bio: string;
  photo: string;
  highlight?: boolean;
  links: { label: string; url: string }[];
};

/**
 * Today's date as YYYY-MM-DD in Belém, where the students are. UTC would already be tomorrow from 9 p.m. local time.
 * Called on every render instead of at import, so a long-lived server process doesn't keep yesterday's date.
 */
export const today = (now = new Date()) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Belem" }).format(now);

export const eventoPassado = (
  e: Pick<Evento, "date" | "status">,
  hoje = today(),
) => e.status === "past" || (e.status !== "upcoming" && e.date < hoje);

export const eventos: Evento[] = load("eventos", (d, { body }, slug) => ({
  slug,
  body,
  title: str(d.title),
  date: str(d.date),
  time: clockTime(d.time),
  location: str(d.location),
  category: str(d.category),
  organizer: str(d.organizer),
  image: str(d.image),
  url: httpUrl(d.url),
  status: str(d.status),
})).sort((a, b) => a.date.localeCompare(b.date));
export const proximosEventos = () => eventos.filter((e) => !eventoPassado(e));
export const eventosPassados = () =>
  eventos.filter((e) => eventoPassado(e)).reverse();

export const projetos: Projeto[] = load("projetos", (d, _b, slug) => ({
  slug,
  title: str(d.title),
  author: str(d.author),
  description: str(d.description),
  image: str(d.image),
  url: httpUrl(d.url),
  featured: !!d.featured,
  month_project: !!d.month_project,
})).sort(
  (a, b) =>
    Number(b.featured) - Number(a.featured) || a.title.localeCompare(b.title),
);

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
];
export const acervo: Recurso[] = load("acervo", (d, _b, slug) => ({
  slug,
  title: str(d.title),
  type: str(d.type),
  category: str(d.category),
  description: str(d.description),
  url: str(d.url),
  image: str(d.image),
}));

export const manuais: Manual[] = load(
  "manuais",
  (d, { html, headings }, slug) => ({
    slug,
    html,
    headings,
    title: str(d.title),
    description: str(d.description),
    category: str(d.category) || "Geral",
    updated: str(d.updated),
    related: arr(d.related),
  }),
);

export const avisos: Aviso[] = load("avisos", (d, { html }, slug) => ({
  slug,
  // A notice sits in the home page banner, so its links open in a new tab instead of leaving the site.
  html: html.replaceAll("<a ", '<a target="_blank" rel="noreferrer" '),
  title: str(d.title),
  date: str(d.date),
  important: !!d.important,
})).sort((a, b) => b.date.localeCompare(a.date));

export const produtos: Produto[] = load("lojinha", (d, { html }, slug) => ({
  slug,
  html,
  title: str(d.title),
  price: str(d.price),
  images: arr(d.images),
  sizes: arr(d.sizes).map(String),
  availability: str(d.availability),
  whatsapp: str(d.whatsapp),
}));

const gestaoData: Frontmatter = load("gestao", (d) => d)[0] ?? {};
export const gestao = {
  demo: !!gestaoData.demo,
  intro: str(gestaoData.intro),
  photo: str(gestaoData.photo),
  members: arr<Integrante>(gestaoData.members).map((m) => ({
    ...m,
    links: arr<{ label: string; url: string }>(m.links),
  })),
};

const siteData: Frontmatter = load("site", (d) => d)[0] ?? {};
export const site = {
  whatsapp: str(siteData.whatsapp),
  vote_url: str(siteData.vote_url),
  instagram: str(siteData.instagram),
  email: str(siteData.email),
  gestao_periodo: str(siteData.gestao_periodo),
};

/** Only a price with an amount can be ordered; text such as "Em breve" marks a product that isn't on sale yet. */
export const produtoAVenda = (p: Pick<Produto, "price">) => /\d/.test(p.price);

export const whatsappLink = (p: Produto) => {
  const n = (p.whatsapp || site.whatsapp).replace(/\D/g, "");
  return `https://wa.me/${n}?text=${encodeURIComponent(`Olá! Tenho interesse em: ${p.title}`)}`;
};
