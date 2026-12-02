import type { Rect } from "@/lib/mural-geometry";

/**
 * Uma contribuição aprovada como o quadro a mostra: a imagem convertida e onde o autor a posicionou, em unidades do
 * quadro.
 */
export interface Contribution extends Rect {
  slug: string;
  name: string;
  /** Ano em que o autor ingressou no curso. */
  turma: string;
  image: string;
}

/**
 * Contribuição a caminho de "Deixar minha marca" até o quadro. Guardada na memória: sobrevive a trocas de página dentro
 * do site (ClientRouter), mas não a um recarregamento.
 */
export interface Draft {
  png: Blob;
  url: string;
  width: number;
  height: number;
}

let draft: Draft | null = null;

export function setDraft(next: Draft | null): void {
  if (draft) URL.revokeObjectURL(draft.url);
  draft = next;
}

export const getDraft = (): Draft | null => draft;
