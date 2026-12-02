// O que os scripts de aprovação e remoção do mural compartilham: onde ficam as contribuições aprovadas e como uma
// execução informa o workflow do GitHub que a iniciou.

import { existsSync } from "node:fs";
import { appendFile, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse as parseYaml } from "yaml";
import { contribuicaoSchema, type Contribuicao } from "../src/lib/schemas.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const CONTENT_DIR = path.join(ROOT, "content/mural");
export const IMAGE_DIR = path.join(ROOT, "public/images/mural");

export const contentPath = (slug: string) =>
  path.join(CONTENT_DIR, `${slug}.md`);
export const imagePath = (slug: string) => path.join(IMAGE_DIR, `${slug}.png`);

export type ApprovedContribution = Contribuicao & { slug: string };

/** Lê content/mural com o mesmo schema usado no build do site, então um arquivo quebrado falha aqui também. */
export async function readApproved(): Promise<ApprovedContribution[]> {
  if (!existsSync(CONTENT_DIR)) return [];
  const files = (await readdir(CONTENT_DIR)).filter((f) => f.endsWith(".md"));
  return Promise.all(
    files.map(async (file) => {
      const src = await readFile(path.join(CONTENT_DIR, file), "utf8");
      const frontmatter = src.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "";
      const parsed = contribuicaoSchema.safeParse(parseYaml(frontmatter));
      if (!parsed.success)
        throw new Error(`content/mural/${file}: ${parsed.error.message}`);
      return { slug: file.replace(/\.md$/, ""), ...parsed.data };
    }),
  );
}

/** Imprime o resumo e o entrega, junto com as saídas do step, ao workflow. */
export async function report(
  summary: string,
  outputs: Record<string, string>,
): Promise<void> {
  console.log(summary);
  if (process.env["GITHUB_STEP_SUMMARY"])
    await appendFile(process.env["GITHUB_STEP_SUMMARY"], `${summary}\n`);
  if (process.env["GITHUB_OUTPUT"])
    await appendFile(
      process.env["GITHUB_OUTPUT"],
      Object.entries(outputs)
        .map(([key, value]) => `${key}=${value}\n`)
        .join(""),
    );
}

/**
 * Roda `main` quando o arquivo é executado diretamente (não importado), fazendo o step do workflow falhar com uma
 * mensagem legível.
 */
export function runAsScript(
  moduleUrl: string,
  main: () => Promise<void>,
): void {
  if (
    !process.argv[1] ||
    path.resolve(process.argv[1]) !== fileURLToPath(moduleUrl)
  )
    return;
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
