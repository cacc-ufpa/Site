// Remove uma contribuição aprovada do mural: apaga os seus dois arquivos para que o próximo deploy a tire do quadro.
// Executado por .github/workflows/mural-remove.yml, que também apaga o envio original do Netlify Forms.
//
//   node scripts/mural-remove.ts <código-slug-ou-id-do-envio>

import { rm } from "node:fs/promises";
import { matchesContribution } from "../src/lib/mural-submission.ts";
import {
  contentPath,
  imagePath,
  readApproved,
  report,
  runAsScript,
} from "./mural-files.ts";

export interface Removal {
  slug: string;
  /** ID do envio no Netlify, para que o workflow também apague o envio original. */
  submission: string;
}

export async function remove(reference: string): Promise<Removal> {
  const matches = (await readApproved()).filter((c) =>
    matchesContribution(reference, c),
  );
  if (matches.length === 0)
    throw new Error(
      `Nenhuma contribuição aprovada corresponde a "${reference}"`,
    );
  if (matches.length > 1)
    throw new Error(
      `"${reference}" corresponde a ${matches.length} contribuições (${matches.map((c) => c.slug).join(", ")}); use o slug`,
    );
  const [{ slug, submission }] = matches as [(typeof matches)[number]];
  await rm(contentPath(slug));
  await rm(imagePath(slug), { force: true });
  return { slug, submission };
}

async function main() {
  const reference = process.argv[2]?.trim();
  if (!reference)
    throw new Error(
      "Uso: node scripts/mural-remove.ts <código-slug-ou-id-do-envio>",
    );
  const { slug, submission } = await remove(reference);
  await report(`Removida: ${slug}.`, { slug, submission });
}

runAsScript(import.meta.url, main);
