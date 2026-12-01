/** Rules the pages apply to content: what counts as past, open or on sale, and how dates read. */
import type { Evento, Oportunidade, Produto } from "@/lib/schemas";

/**
 * Today's date as YYYY-MM-DD in Belém, where the students are. UTC would already be tomorrow from 9 p.m. local time.
 * Pages are built once a day at midnight in Belém (see docs/PERFORMANCE.md), so this is the day the visitor sees.
 */
export const today = (now = new Date()) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Belem" }).format(now);

export const eventoPassado = (
  e: Pick<Evento, "date" | "status">,
  hoje = today(),
) => e.status === "past" || (e.status !== "upcoming" && e.date < hoje);

/** An opportunity without a deadline or an explicit status is NOT assumed to be open. */
export function oportunidadeAberta(
  o: Pick<Oportunidade, "deadline" | "status">,
  hoje = today(),
): boolean {
  if (["encerrada", "cancelada", "fechada"].includes(o.status)) return false;
  if (o.deadline) return o.deadline >= hoje;
  return o.status === "aberta" || o.status === "sem_prazo";
}

export function statusOportunidade(
  o: Pick<Oportunidade, "deadline" | "status">,
  hoje = today(),
): string {
  if (o.status === "consulta") return "Consultar fonte oficial";
  if (o.status === "cancelada") return "Cancelada";
  if (o.status === "encerrada" || o.status === "fechada") return "Encerrada";
  if (o.deadline)
    return oportunidadeAberta(o, hoje)
      ? "Inscrições abertas"
      : "Prazo encerrado";
  if (o.status === "aberta") return "Inscrições abertas";
  if (o.status === "sem_prazo") return "Sem prazo definido";
  return "Situação a confirmar";
}

export function dataPtBr(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const [ano, mes, dia] = value.split("-");
  return `${dia}/${mes}/${ano}`;
}

/** Only a price with an amount can be ordered; text such as "Em breve" marks a product that isn't on sale yet. */
export const produtoAVenda = (p: Pick<Produto, "price">) => /\d/.test(p.price);

/** WhatsApp link with the product in the message; the product's own number wins over the site's default one. */
export const whatsappLink = (
  p: Pick<Produto, "title" | "whatsapp">,
  defaultNumber: string,
) => {
  const n = (p.whatsapp || defaultNumber).replace(/\D/g, "");
  return `https://wa.me/${n}?text=${encodeURIComponent(`Olá! Tenho interesse em: ${p.title}`)}`;
};

/** The first real paragraph of an event's Markdown body, as plain text, for its card. */
export function eventSummary(body: string): string {
  const paragraph = body
    .split(/\r?\n\s*\r?\n/)
    .map((part) => part.trim())
    .find(
      (part) => part && !/^(?:#{1,6}\s|>|[-*+]\s|\d+\.\s|```|!\[|<)/.test(part),
    );

  return (paragraph ?? "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_`~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
