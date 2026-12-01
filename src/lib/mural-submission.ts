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

/** No 0/O or 1/I/L: moderators copy the code by hand from the notification email into the approval workflow. */
const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const CODE_LENGTH = 6;

/** Short code shown in the Netlify notification email, so moderators without Netlify access can name a submission. */
export function newSubmissionCode(): string {
  return Array.from(
    crypto.getRandomValues(new Uint8Array(CODE_LENGTH)),
    (n) => CODE_ALPHABET[n % CODE_ALPHABET.length],
  ).join("");
}

/** Whether a moderator's reference, the code from the email or the Netlify submission ID, names this submission. */
export function matchesSubmission(
  reference: string,
  submission: { id: string; data: Record<string, unknown> },
): boolean {
  const wanted = reference.trim();
  if (!wanted) return false;
  return (
    submission.id === wanted ||
    String(submission.data["code"] ?? "") === wanted.toUpperCase()
  );
}

/**
 * Whether a moderator's reference names this approved contribution: its slug, or the same code or Netlify ID that
 * approved it (contributions approved before those were stored only answer to their slug).
 */
export function matchesContribution(
  reference: string,
  contribution: { slug: string; data: Record<string, unknown> },
): boolean {
  const { slug, data } = contribution;
  return (
    reference.trim() === slug ||
    matchesSubmission(reference, { id: String(data["submission"] ?? ""), data })
  );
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
    ...(/^\d{4}$/.test(turma) && year >= 1970 && year <= CURRENT_YEAR
      ? []
      : (["turma"] as const)),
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
  body.set("code", newSubmissionCode());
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
  if (!response.ok)
    throw new Error(`Netlify Forms answered ${response.status}`);
  return "sent";
}
