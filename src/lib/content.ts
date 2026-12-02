/** Regras que as páginas aplicam ao conteúdo: o que conta como passado, aberto ou à venda, e como as datas aparecem. */
import type { Evento, Oportunidade, Produto } from "@/lib/schemas";

/**
 * A data de hoje como AAAA-MM-DD em Belém, onde estão os estudantes. Em UTC já seria amanhã a partir das 21h no horário
 * local. As páginas são geradas uma vez por dia à meia-noite em Belém (veja docs/ARCHITECTURE.md), então este é o dia
 * que o visitante vê.
 */
export const today = (now = new Date()) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Belem" }).format(now);

export const eventoPassado = (
  e: Pick<Evento, "date" | "status">,
  hoje = today(),
) => e.status === "past" || (e.status !== "upcoming" && e.date < hoje);

/** Uma oportunidade sem prazo ou status explícito NÃO é considerada aberta. */
export function oportunidadeAberta(
  o: Pick<Oportunidade, "deadline" | "status">,
  hoje = today(),
): boolean {
  if (o.status === "encerrada" || o.status === "cancelada") return false;
  if (o.deadline) return o.deadline >= hoje;
  return o.status === "aberta" || o.status === "sem_prazo";
}

export function statusOportunidade(
  o: Pick<Oportunidade, "deadline" | "status">,
  hoje = today(),
): string {
  if (o.status === "consulta") return "Consultar fonte oficial";
  if (o.status === "cancelada") return "Cancelada";
  if (o.status === "encerrada") return "Encerrada";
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

/** Só um preço com valor pode ser pedido; um texto como "Em breve" marca um produto que ainda não está à venda. */
export const produtoAVenda = (p: Pick<Produto, "price">) => /\d/.test(p.price);

/**
 * Link do WhatsApp com o produto na mensagem; o número do próprio produto tem prioridade sobre o número padrão do site.
 */
export const whatsappLink = (
  p: Pick<Produto, "title" | "whatsapp">,
  defaultNumber: string,
) => {
  const n = (p.whatsapp || defaultNumber).replace(/\D/g, "");
  return `https://wa.me/${n}?text=${encodeURIComponent(`Olá! Tenho interesse em: ${p.title}`)}`;
};

/** O primeiro parágrafo de verdade do corpo em Markdown de um evento, como texto simples, para o card. */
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

export interface InlineSegment {
  text: string;
  bold: boolean;
  italic: boolean;
}

/** Os trechos entre `marker` são os de índice ímpar depois do split; um marcador sem par fica como foi digitado. */
const splitMarked = (text: string, marker: RegExp) =>
  text.split(marker).map((part, i) => ({ part, marked: i % 2 === 1 }));

/**
 * Divide um texto do frontmatter em trechos com `**negrito**` e `_itálico_`, que podem se aninhar
 * (`**_Particle Swarm Optimization_ (PSO)**`). Devolver trechos, em vez de HTML, deixa o Astro escapar o texto: o
 * frontmatter nunca vira marcação.
 */
export function inlineSegments(text: string): InlineSegment[] {
  return splitMarked(text, /\*\*(.+?)\*\*/)
    .flatMap(({ part, marked: bold }) =>
      splitMarked(part, /(?<![\p{L}\p{N}])_(.+?)_(?![\p{L}\p{N}])/u).map(
        ({ part: segment, marked: italic }) => ({
          text: segment,
          bold,
          italic,
        }),
      ),
    )
    .filter((segment) => segment.text);
}
