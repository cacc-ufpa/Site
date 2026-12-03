import type { Rect } from "@/lib/mural-geometry";

/** Nome do formulário no Netlify Forms; o script de aprovação busca os envios por ele. */
export const MURAL_FORM = "mural";

/**
 * Campos do formulário do mural, além do honeypot. O Netlify Forms só aceita campos que encontrou no HTML estático do
 * formulário no deploy, então /mural/enviar renderiza uma cópia oculta do formulário a partir desta lista.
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
  /** Ano em que o autor ingressou no curso. */
  turma: string;
  rect: Rect;
  png: Blob;
  /** Token do reCAPTCHA; o Netlify Forms o confere e descarta o envio sem ele. */
  recaptchaToken: string;
}

/** Sem 0/O nem 1/I/L: os moderadores copiam o código à mão do e-mail de aviso para o workflow de aprovação. */
const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const CODE_LENGTH = 6;

/**
 * Código curto exibido no e-mail de aviso do Netlify, para que moderadores sem acesso ao Netlify consigam identificar
 * um envio.
 */
export function newSubmissionCode(): string {
  return Array.from(
    crypto.getRandomValues(new Uint8Array(CODE_LENGTH)),
    (n) => CODE_ALPHABET[n % CODE_ALPHABET.length],
  ).join("");
}

/** Se a referência de um moderador, o código do e-mail ou o ID do envio no Netlify, identifica este envio. */
export function matchesSubmission(
  reference: string,
  submission: { id: string; code: string },
): boolean {
  const wanted = reference.trim();
  if (!wanted) return false;
  return submission.id === wanted || submission.code === wanted.toUpperCase();
}

/**
 * Se a referência de um moderador identifica esta contribuição aprovada: o slug dela, ou o código ou o ID do Netlify
 * que a aprovou.
 */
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
 * Campos que violam as regras de envio; vazio quando ele pode seguir. O formulário os verifica antes de enviar, e o
 * script de aprovação de novo, já que qualquer pessoa pode enviar direto para o formulário.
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

/**
 * Envia a contribuição para moderação. Resolve para `simulated` no desenvolvimento local, onde o Netlify Forms não
 * existe.
 */
export async function submitContribution({
  name,
  turma,
  rect,
  png,
  recaptchaToken,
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
  body.set("g-recaptcha-response", recaptchaToken);
  if (import.meta.env.DEV) return "simulated";
  // O Netlify Forms aceita o post em qualquer caminho estático; a página que contém o formulário é o caminho natural.
  const response = await fetch("/mural/enviar", { method: "POST", body });
  if (!response.ok)
    throw new Error(`O Netlify Forms respondeu ${response.status}`);
  return "sent";
}
