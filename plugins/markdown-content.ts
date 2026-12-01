import { readFile } from "node:fs/promises";
import { marked } from "marked";
import type { Plugin } from "vite";
import { parse as parseYaml } from "yaml";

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

export type Heading = { id: string; text: string };

/** A content file as the site reads it: front matter, the raw Markdown and that Markdown already rendered. */
export interface ContentFile {
  data: Frontmatter;
  body: string;
  html: string;
  headings: Heading[];
}

/** Import suffix that hands a Markdown file over as a parsed `ContentFile`. */
export const CONTENT_QUERY = "?content";

function parseFrontmatter(src: string): { data: Frontmatter; body: string } {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: src };
  return {
    data: (parseYaml(m[1] ?? "") as Frontmatter | null) ?? {},
    body: m[2] ?? "",
  };
}

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

function renderMarkdown(body: string): { html: string; headings: Heading[] } {
  const headings: Heading[] = [];
  const html = (marked.parse(body, { async: false }) as string).replace(
    /<h([1-6])>(.*?)<\/h\1>/g,
    (_, level: string, inner: string) => {
      const text = inner.replace(/<[^>]+>/g, "");
      const id = slugify(text);
      if (level === "2") headings.push({ id, text });
      return `<h${level} id="${id}">${inner}</h${level}>`;
    },
  );
  return { html, headings };
}

function parseContentFile(src: string): ContentFile {
  const { data, body } = parseFrontmatter(src);
  return { data, body, ...renderMarkdown(body) };
}

/**
 * Parses Markdown imported with `CONTENT_QUERY` while the site builds, so the browser receives plain data instead of
 * downloading a YAML parser and a Markdown renderer to do it on every visit.
 */
export function markdownContent(): Plugin {
  return {
    name: "cacc:markdown-content",
    enforce: "pre",
    async load(id) {
      if (!id.endsWith(`.md${CONTENT_QUERY}`)) return null;
      const file = id.slice(0, -CONTENT_QUERY.length);
      this.addWatchFile(file);
      const content = parseContentFile(await readFile(file, "utf8"));
      return `export default ${JSON.stringify(content)};`;
    },
  };
}
