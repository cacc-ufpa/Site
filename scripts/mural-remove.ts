// Removes one approved mural contribution: deletes its two files so the next deploy takes it off the board.
// Run by .github/workflows/mural-remove.yml, which also deletes the original submission from Netlify Forms.
//
//   node scripts/mural-remove.ts <code-slug-or-submission-id>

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
  /** Netlify submission ID, so the workflow can delete the original submission too. */
  submission: string;
}

export async function remove(reference: string): Promise<Removal> {
  const matches = (await readApproved()).filter((c) =>
    matchesContribution(reference, c),
  );
  if (matches.length === 0)
    throw new Error(`No approved contribution matches "${reference}"`);
  if (matches.length > 1)
    throw new Error(
      `"${reference}" matches ${matches.length} contributions (${matches.map((c) => c.slug).join(", ")}); use the slug`,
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
      "Usage: node scripts/mural-remove.ts <code-slug-or-submission-id>",
    );
  const { slug, submission } = await remove(reference);
  await report(`Removida: ${slug}.`, { slug, submission });
}

runAsScript(import.meta.url, main);
