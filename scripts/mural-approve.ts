// Approves one mural submission from Netlify Forms: downloads it, re-encodes the image, places it (moving it to the
// nearest free spot if another approved contribution took the area first) and writes the files the site reads.
// Run by .github/workflows/mural-approve.yml; plain Node runs this TypeScript directly (Node 24+).
//
//   NETLIFY_AUTH_TOKEN=… NETLIFY_SITE_ID=… node scripts/mural-approve.ts <code-or-submission-id>

import { existsSync } from "node:fs";
import { appendFile, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { parse as parseYaml } from "yaml";
import { placeApproved, type Rect } from "../src/lib/mural-geometry.ts";
import { MURAL_FORM, matchesSubmission } from "../src/lib/mural-submission.ts";
import { MAX_SIDE } from "../src/lib/whiteboard.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CONTENT_DIR = path.join(ROOT, "content/mural");
const IMAGE_DIR = path.join(ROOT, "public/images/mural");

interface NetlifySubmission {
  id: string;
  form_name: string;
  created_at: string;
  data: Record<string, unknown>;
}

async function netlify<T>(endpoint: string): Promise<T> {
  const response = await fetch(`https://api.netlify.com/api/v1${endpoint}`, {
    headers: { Authorization: `Bearer ${requireEnv("NETLIFY_AUTH_TOKEN")}` },
  });
  if (!response.ok) throw new Error(`Netlify API ${endpoint}: ${response.status}`);
  return (await response.json()) as T;
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

async function findSubmission(reference: string): Promise<NetlifySubmission> {
  const site = requireEnv("NETLIFY_SITE_ID");
  for (let page = 1; ; page++) {
    const batch = await netlify<NetlifySubmission[]>(
      `/sites/${site}/submissions?per_page=100&page=${page}`,
    );
    const found = batch.find((s) => matchesSubmission(reference, s));
    if (found) return found;
    if (batch.length < 100) throw new Error(`Submission ${reference} not found on Netlify`);
  }
}

/** File fields arrive as an object with a temporary download URL (or, in older payloads, the URL itself). */
function fileUrl(field: unknown): string {
  if (typeof field === "string") return field;
  if (field && typeof field === "object" && "url" in field) return String(field.url);
  throw new Error("Submission has no image");
}

async function download(url: string): Promise<Buffer> {
  let response = await fetch(url);
  // Signed storage URLs reject an Authorization header; Netlify-hosted ones need it.
  if (response.status === 401 || response.status === 403) {
    response = await fetch(url, {
      headers: { Authorization: `Bearer ${requireEnv("NETLIFY_AUTH_TOKEN")}` },
    });
  }
  if (!response.ok) throw new Error(`Image download failed: ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

async function approvedRects(): Promise<Rect[]> {
  if (!existsSync(CONTENT_DIR)) return [];
  const files = (await readdir(CONTENT_DIR)).filter((f) => f.endsWith(".md"));
  return Promise.all(
    files.map(async (file) => {
      const src = await readFile(path.join(CONTENT_DIR, file), "utf8");
      const data = parseYaml(src.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "") ?? {};
      return { x: data.x, y: data.y, width: data.width, height: data.height };
    }),
  );
}

export interface Approval {
  slug: string;
  rect: Rect;
  moved: boolean;
}

/** Turns a submission into content/mural/<slug>.md and public/images/mural/<slug>.png. */
export async function approve(submission: NetlifySubmission, image: Buffer): Promise<Approval> {
  if (submission.form_name !== MURAL_FORM)
    throw new Error(`Submission is from form "${submission.form_name}"`);
  const { data } = submission;
  const name = String(data["name"] ?? "")
    .trim()
    .slice(0, 60);
  const turma = String(data["turma"] ?? "").trim();
  if (!name) throw new Error("Submission has no name");
  if (!/^\d{4}$/.test(turma)) throw new Error(`Invalid turma "${turma}"`);
  const requested = {
    x: Number(data["x"]),
    y: Number(data["y"]),
    width: Number(data["width"]),
    height: Number(data["height"]),
  };
  if (!Object.values(requested).every(Number.isFinite)) throw new Error("Invalid position");

  const date = submission.created_at.slice(0, 10);
  const slug = `${date}-${slugify(name) || "contribuicao"}-${submission.id.slice(-6)}`;
  const mdPath = path.join(CONTENT_DIR, `${slug}.md`);
  if (existsSync(mdPath)) throw new Error(`Already approved: ${slug}`);

  // Re-encoding drops whatever the browser sent besides pixels (metadata, extra chunks) and caps the size.
  const { data: png, info } = await sharp(image)
    .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true })
    .ensureAlpha()
    .png()
    .toBuffer({ resolveWithObject: true });

  const { rect, moved } = placeApproved(requested, info, await approvedRects());

  await mkdir(IMAGE_DIR, { recursive: true });
  await mkdir(CONTENT_DIR, { recursive: true });
  await writeFile(path.join(IMAGE_DIR, `${slug}.png`), png);
  // JSON strings are valid YAML double-quoted scalars, which keeps names with quotes or colons safe.
  const frontmatter = [
    `name: ${JSON.stringify(name)}`,
    `turma: ${JSON.stringify(turma)}`,
    `image: ${JSON.stringify(`/images/mural/${slug}.png`)}`,
    `x: ${rect.x}`,
    `y: ${rect.y}`,
    `width: ${rect.width}`,
    `height: ${rect.height}`,
    `date: ${date}`,
  ].join("\n");
  await writeFile(mdPath, `---\n${frontmatter}\n---\n`);
  return { slug, rect, moved };
}

async function main() {
  const reference = process.argv[2]?.trim();
  if (!reference) throw new Error("Usage: node scripts/mural-approve.ts <code-or-submission-id>");
  const submission = await findSubmission(reference);
  const { slug, rect, moved } = await approve(
    submission,
    await download(fileUrl(submission.data["image"])),
  );
  const summary = moved
    ? `Aprovada: ${slug}. O lugar pedido já estava ocupado; foi movida para x=${rect.x}, y=${rect.y}.`
    : `Aprovada: ${slug}, em x=${rect.x}, y=${rect.y}.`;
  console.log(summary);
  if (process.env["GITHUB_STEP_SUMMARY"])
    await appendFile(process.env["GITHUB_STEP_SUMMARY"], `${summary}\n`);
  if (process.env["GITHUB_OUTPUT"])
    await appendFile(process.env["GITHUB_OUTPUT"], `slug=${slug}\n`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
