import type { Rect } from "@/lib/mural-geometry";

/** Form name in Netlify Forms; the approval script looks submissions up by it. */
export const MURAL_FORM = "mural";

/**
 * Fields of the mural form, besides the honeypot. Netlify Forms only accepts fields it found in the form's static HTML
 * at deploy time, so /mural/enviar renders a hidden copy of the form from this list.
 */
export const MURAL_FIELDS = [
  "code",
  "name",
  "turma",
  "x",
  "y",
  "width",
  "height",
  "consent",
  "image",
] as const;
export const HONEYPOT_FIELD = "bot-field";

export const MAX_NAME_LENGTH = 60;
const FIRST_TURMA = 1970;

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
  submission: { id: string; code: string },
): boolean {
  const wanted = reference.trim();
  if (!wanted) return false;
  return submission.id === wanted || submission.code === wanted.toUpperCase();
}

/** Whether a moderator's reference names this approved contribution: its slug, or the code or Netlify ID that approved it. */
export function matchesContribution(
  reference: string,
  contribution: { slug: string; code: string; submission: string },
): boolean {
  return (
    reference.trim() === contribution.slug ||
    matchesSubmission(reference, {
      id: contribution.submission,
      code: contribution.code,
    })
  );
}

export type SubmissionField = "name" | "turma";

/**
 * Fields that break the submission rules; empty when it can go. The form checks them before sending and the approval
 * script again, since anyone can post to the form directly.
 */
export function invalidFields(
  { name, turma }: Pick<Submission, SubmissionField>,
  now = new Date(),
): SubmissionField[] {
  const year = Number(turma);
  const trimmed = name.trim();
  return [
    ...(trimmed && trimmed.length <= MAX_NAME_LENGTH
      ? []
      : (["name"] as const)),
    ...(/^\d{4}$/.test(turma) &&
    year >= FIRST_TURMA &&
    year <= now.getFullYear()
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
  body.set(HONEYPOT_FIELD, "");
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
  // Netlify Forms takes the post on any static path; the page holding the form is the natural one.
  const response = await fetch("/mural/enviar", { method: "POST", body });
  if (!response.ok)
    throw new Error(`Netlify Forms answered ${response.status}`);
  return "sent";
}
