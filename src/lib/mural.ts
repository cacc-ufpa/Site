import type { Rect } from "@/lib/mural-geometry";

/** An approved contribution as the board shows it: the converted image and where its author placed it, in board units. */
export interface Contribution extends Rect {
  slug: string;
  name: string;
  /** Year the author entered the course. */
  turma: string;
  image: string;
}

/** Contribution on its way from "Deixar minha marca" to the board. Kept in memory: it survives page changes within the site (ClientRouter), not a reload. */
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
