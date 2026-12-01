import { parse as parseYaml } from "yaml";
import { marked } from "marked";

/* Markdown files are discovered at build time via Vite glob imports. */
const raw = {
  eventos: import.meta.glob("/content/eventos/*.md", {
    query: "?raw",
    import: "default",
    eager: true,
  }),
  projetos: import.meta.glob("/content/projetos/*.md", {
    query: "?raw",
    import: "default",
    eager: true,
  }),
  acervo: import.meta.glob("/content/acervo/*.md", {
    query: "?raw",
    import: "default",
    eager: true,
  }),
  manuais: import.meta.glob("/content/manuais/*.md", {
    query: "?raw",
    import: "default",
    eager: true,
  }),
  avisos: import.meta.glob("/content/avisos/*.md", {
    query: "?raw",
    import: "default",
    eager: true,
  }),
  lojinha: import.meta.glob("/content/lojinha/*.md", {
    query: "?raw",
    import: "default",
    eager: true,
  }),
  gestao: import.meta.glob("/content/gestao/*.md", {
    query: "?raw",
    import: "default",
    eager: true,
  }),
  site: import.meta.glob("/content/site.md", { query: "?raw", import: "default", eager: true }),
} as Record<string, Record<string, string>>;

/** Fields the loaders read. Naming them makes a misspelled field a type error instead of a silently empty value. */
type FrontmatterField =
  | "title"
  | "description"
  | "date"
  | "updated"
  | "time"
  | "location"
  | "category"
  | "organizer"
  | "organization"
  | "author"
  | "type"
  | "status"
  | "deadline"
  | "image"
  | "images"
  | "url"
  | "source_url"
  | "tags"
  | "related"
  | "featured"
  | "month_project"
  | "important"
  | "price"
  | "sizes"
  | "availability"
  | "whatsapp"
  | "published"
  | "draft"
  | "demo"
  | "intro"
  | "photo"
  | "members"
  | "vote_url"
  | "instagram"
  | "email"
  | "gestao_periodo"
  | "name"
  | "turma"
  | "x"
  | "y"
  | "width"
  | "height";
/** Values come straight from hand-written YAML, so each loader normalizes them before use. */
export type Frontmatter = { readonly [K in FrontmatterField]?: unknown };

export function parseFrontmatter(src: string): { data: Frontmatter; body: string } {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: src };
  return { data: (parseYaml(m[1] ?? "") as Frontmatter | null) ?? {}, body: m[2] ?? "" };
}

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

export type Heading = { id: string; text: string };

export function renderMarkdown(body: string): { html: string; headings: Heading[] } {
  const headings: Heading[] = [];
  let html = marked.parse(body, { async: false }) as string;

  html = html.replace(/<h([1-6])>(.*?)<\/h\1>/g, (_, level: string, inner: string) => {
    const text = inner.replace(/<[^>]+>/g, "");
    const id = slugify(text);

    if (level === "2") {
      headings.push({ id, text });
    }

    return `<h${level} id="${id}">${inner}</h${level}>`;
  });

  return { html, headings };
}

function load<T>(kind: string, map: (data: Frontmatter, body: string, slug: string) => T): T[] {
  return Object.entries(raw[kind] ?? {}).map(([path, src]) => {
    const slug = path.split("/").pop()!.replace(/\.md$/, "");
    const { data, body } = parseFrontmatter(src);
    return map(data, body, slug);
  });
}

const str = (v: unknown) => (v == null ? "" : String(v));
const arr = <T = string>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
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
  past: boolean;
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
  body: string;
};
export type Aviso = { slug: string; title: string; date: string; important: boolean; body: string };
export type Produto = {
  slug: string;
  title: string;
  price: string;
  images: string[];
  sizes: string[];
  availability: string;
  whatsapp: string;
  body: string;
};
export type Integrante = {
  name: string;
  role: string;
  bio: string;
  photo: string;
  highlight?: boolean;
  links: { label: string; url: string }[];
};

const today = () => new Date().toISOString().slice(0, 10);

export const eventos: Evento[] = load("eventos", (d, body, slug) => ({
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
  past: d.status === "past" || (d.status !== "upcoming" && str(d.date) < today()),
})).sort((a, b) => a.date.localeCompare(b.date));
export const proximosEventos = eventos.filter((e) => !e.past);
export const eventosPassados = eventos.filter((e) => e.past).reverse();

export const projetos: Projeto[] = load("projetos", (d, _b, slug) => ({
  slug,
  title: str(d.title),
  author: str(d.author),
  description: str(d.description),
  image: str(d.image),
  url: httpUrl(d.url),
  featured: !!d.featured,
  month_project: !!d.month_project,
})).sort((a, b) => Number(b.featured) - Number(a.featured) || a.title.localeCompare(b.title));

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

export const manuais: Manual[] = load("manuais", (d, body, slug) => ({
  slug,
  body,
  title: str(d.title),
  description: str(d.description),
  category: str(d.category) || "Geral",
  updated: str(d.updated),
  related: arr(d.related),
}));

export const avisos: Aviso[] = load("avisos", (d, body, slug) => ({
  slug,
  body,
  title: str(d.title),
  date: str(d.date),
  important: !!d.important,
})).sort((a, b) => b.date.localeCompare(a.date));

export const produtos: Produto[] = load("lojinha", (d, body, slug) => ({
  slug,
  body,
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
