/** Class lists shared by Astro components and React islands, so both render the same look. */

/** Filter control: outlined at rest, filled with the accent when pressed (buttons) or checked (check box labels). */
export const FILTER_CHIP_CLASS =
  "shrink-0 cursor-pointer border border-paper/30 px-3 py-2 text-xs uppercase hover:border-accent aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-ink has-checked:border-accent has-checked:bg-accent has-checked:text-ink";

/** Small uppercase link that leads to another page ("Ver mais", back links). */
export const NAV_LINK_CLASS =
  "inline-flex items-center gap-2 text-xs uppercase text-muted underline-offset-4 hover:text-accent hover:underline";

/** Root of a card in a grid; `reveal` fades it in on scroll. */
export const CARD_CLASS = "reveal flex flex-col overflow-hidden";

export const LIST_ARROW_CLASS =
  "size-5 shrink-0 text-paper transition-colors group-hover:text-accent";

/** Highlighted note: empty states and short notices (Notice.astro and the islands). */
export const NOTICE_CLASS =
  "border-l-2 border-accent bg-card px-5 py-4 text-sm text-paper/70";
