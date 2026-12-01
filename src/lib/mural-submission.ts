import type { Rect } from "@/lib/mural-geometry";

/** Form name in Netlify Forms; the approval script looks submissions up by it. */
export const MURAL_FORM = "mural";

/**
 * Netlify Forms only registers forms it finds in static HTML at deploy time, and this site renders on the server, so
 * the form is declared in public/__forms.html and submissions post there.
 */
const FORMS_ENDPOINT = "/__forms.html";

export interface Submission {
  name: string;
  /** Year the author entered the course. */
  turma: string;
  rect: Rect;
  png: Blob;
}

const CURRENT_YEAR = new Date().getFullYear();

export type SubmissionField = "name" | "turma";

/** Fields the student still has to fix; empty when the submission can go. */
export function invalidFields({
  name,
  turma,
}: Pick<Submission, SubmissionField>): SubmissionField[] {
  const year = Number(turma);
  return [
    ...(name.trim() ? [] : (["name"] as const)),
    ...(/^\d{4}$/.test(turma) && year >= 1970 && year <= CURRENT_YEAR ? [] : (["turma"] as const)),
  ];
}

/** Sends the contribution for moderation. Resolves to `simulated` in local development, where Netlify Forms doesn't exist. */
export async function submitContribution({
  name,
  turma,
  rect,
  png,
}: Submission): Promise<"sent" | "simulated"> {
  const body = new FormData();
  body.set("form-name", MURAL_FORM);
  body.set("bot-field", "");
  body.set("name", name.trim());
  body.set("turma", turma);
  body.set("x", String(rect.x));
  body.set("y", String(rect.y));
  body.set("width", String(rect.width));
  body.set("height", String(rect.height));
  body.set("consent", "sim");
  body.set("image", png, "contribuicao.png");
  if (import.meta.env.DEV) return "simulated";
  const response = await fetch(FORMS_ENDPOINT, { method: "POST", body });
  if (!response.ok) throw new Error(`Netlify Forms answered ${response.status}`);
  return "sent";
}
