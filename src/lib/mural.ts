import type { ContentFile } from "../../plugins/markdown-content";
import { boardFor, type Rect } from "@/lib/mural-geometry";

/** An approved contribution: the converted image and where its author placed it, in board units. */
export interface Contribution extends Rect {
  slug: string;
  name: string;
  /** Year the author entered the course. */
  turma: string;
  image: string;
}

const raw = import.meta.glob("/content/mural/*.md", {
  query: "?content",
  import: "default",
  eager: true,
}) as Record<string, ContentFile>;

export const contributions: Contribution[] = Object.entries(raw)
  .map(([path, { data }]) => {
    return {
      slug: path.split("/").pop()!.replace(/\.md$/, ""),
      name: String(data.name ?? ""),
      turma: String(data.turma ?? ""),
      image: String(data.image ?? ""),
      x: Number(data.x),
      y: Number(data.y),
      width: Number(data.width),
      height: Number(data.height),
    };
  })
  .filter(
    (c) => c.image && [c.x, c.y, c.width, c.height].every(Number.isFinite),
  );

/** The board as it stands with the approved contributions; it widens on its own as they fill it. */
export const BOARD = boardFor(contributions);

export const turmas = [
  ...new Set(contributions.map((c) => c.turma).filter(Boolean)),
].sort();

/** Contribution on its way from "Deixar minha marca" to the board. Kept in memory: it survives in-app navigation, not a reload. */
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
