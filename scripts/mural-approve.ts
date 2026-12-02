// Aprova um envio do mural no Netlify Forms: baixa o envio, recodifica a imagem, posiciona a contribuição (movendo-a
// para o lugar livre mais próximo se outra contribuição aprovada ocupou a área antes) e escreve os arquivos que o site
// lê. Executado por .github/workflows/mural-approve.yml; o Node puro roda este TypeScript diretamente (Node 24+).
//
//   NETLIFY_AUTH_TOKEN=… NETLIFY_SITE_ID=… node scripts/mural-approve.ts <código-ou-id-do-envio>

import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { placeApproved, type Rect } from "../src/lib/mural-geometry.ts";
import {
  MURAL_FORM,
  invalidFields,
  matchesSubmission,
} from "../src/lib/mural-submission.ts";
import { MAX_SIDE } from "../src/lib/whiteboard.ts";
import {
  CONTENT_DIR,
  IMAGE_DIR,
  contentPath,
  imagePath,
  readApproved,
  report,
  runAsScript,
} from "./mural-files.ts";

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
  if (!response.ok)
    throw new Error(`API do Netlify ${endpoint}: ${response.status}`);
  return (await response.json()) as T;
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Variável de ambiente ausente: ${name}`);
  return value;
}

async function findSubmission(reference: string): Promise<NetlifySubmission> {
  const site = requireEnv("NETLIFY_SITE_ID");
  for (let page = 1; ; page++) {
    const batch = await netlify<NetlifySubmission[]>(
      `/sites/${site}/submissions?per_page=100&page=${page}`,
    );
    const found = batch.find((s) =>
      matchesSubmission(reference, {
        id: s.id,
        code: String(s.data["code"] ?? ""),
      }),
    );
    if (found) return found;
    if (batch.length < 100)
      throw new Error(`Envio ${reference} não encontrado no Netlify`);
  }
}

/** Campos de arquivo chegam como um objeto com uma URL de download temporária. */
function fileUrl(field: unknown): string {
  if (field && typeof field === "object" && "url" in field)
    return String(field.url);
  throw new Error("O envio não tem imagem");
}

async function download(url: string): Promise<Buffer> {
  let response = await fetch(url);
  // URLs assinadas de armazenamento rejeitam o cabeçalho Authorization; as hospedadas no Netlify precisam dele.
  if (response.status === 401 || response.status === 403) {
    response = await fetch(url, {
      headers: { Authorization: `Bearer ${requireEnv("NETLIFY_AUTH_TOKEN")}` },
    });
  }
  if (!response.ok)
    throw new Error(`Falha ao baixar a imagem: ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

export interface Approval {
  slug: string;
  rect: Rect;
  moved: boolean;
}

/** Transforma um envio em content/mural/<slug>.md e public/images/mural/<slug>.png. */
export async function approve(
  submission: NetlifySubmission,
  image: Buffer,
): Promise<Approval> {
  if (submission.form_name !== MURAL_FORM)
    throw new Error(`O envio é do formulário "${submission.form_name}"`);
  const { data } = submission;
  const name = String(data["name"] ?? "").trim();
  const turma = String(data["turma"] ?? "").trim();
  const invalid = invalidFields(
    { name, turma },
    new Date(submission.created_at),
  );
  if (invalid.length > 0)
    throw new Error(
      `Campos inválidos (${invalid.join(", ")}): "${name}", "${turma}"`,
    );
  const requested = {
    x: Number(data["x"]),
    y: Number(data["y"]),
    width: Number(data["width"]),
    height: Number(data["height"]),
  };
  if (!Object.values(requested).every(Number.isFinite))
    throw new Error("Posição inválida");

  const date = submission.created_at.slice(0, 10);
  const slug = `${date}-${slugify(name) || "contribuicao"}-${submission.id.slice(-6)}`;
  const mdPath = contentPath(slug);
  if (existsSync(mdPath)) throw new Error(`Já aprovada: ${slug}`);

  // A recodificação descarta o que o navegador enviou além dos pixels (metadados, chunks extras) e limita o tamanho.
  const { data: png, info } = await sharp(image)
    .resize({
      width: MAX_SIDE,
      height: MAX_SIDE,
      fit: "inside",
      withoutEnlargement: true,
    })
    .ensureAlpha()
    .png()
    .toBuffer({ resolveWithObject: true });

  const { rect, moved } = placeApproved(requested, info, await readApproved());

  await mkdir(IMAGE_DIR, { recursive: true });
  await mkdir(CONTENT_DIR, { recursive: true });
  await writeFile(imagePath(slug), png);
  // Strings JSON são escalares YAML válidos entre aspas duplas, o que mantém seguros nomes com aspas ou dois-pontos.
  // A saída precisa continuar formatada pelo Prettier: o workflow commita direto na `main`, e o CI roda `format:check`.
  const frontmatter = [
    `name: ${JSON.stringify(name)}`,
    `turma: ${JSON.stringify(turma)}`,
    `image: ${JSON.stringify(`/images/mural/${slug}.png`)}`,
    `x: ${rect.x}`,
    `y: ${rect.y}`,
    `width: ${rect.width}`,
    `height: ${rect.height}`,
    `date: ${date}`,
    // Os dois permitem que um moderador remova a contribuição depois pela mesma referência com que a aprovou, e o
    // workflow de remoção apaga o envio no Netlify pelo seu ID.
    `code: ${JSON.stringify(String(data["code"] ?? ""))}`,
    `submission: ${JSON.stringify(submission.id)}`,
  ].join("\n");
  await writeFile(mdPath, `---\n${frontmatter}\n---\n`);
  return { slug, rect, moved };
}

async function main() {
  const reference = process.argv[2]?.trim();
  if (!reference)
    throw new Error(
      "Uso: node scripts/mural-approve.ts <código-ou-id-do-envio>",
    );
  const submission = await findSubmission(reference);
  const { slug, rect, moved } = await approve(
    submission,
    await download(fileUrl(submission.data["image"])),
  );
  const summary = moved
    ? `Aprovada: ${slug}. O lugar pedido já estava ocupado; foi movida para x=${rect.x}, y=${rect.y}.`
    : `Aprovada: ${slug}, em x=${rect.x}, y=${rect.y}.`;
  await report(summary, { slug });
}

runAsScript(import.meta.url, main);
