/** Listas de classes compartilhadas por componentes Astro e ilhas React, para que os dois tenham o mesmo visual. */

/**
 * Controle de filtro: contornado em repouso, preenchido com a cor de destaque quando pressionado (botões) ou marcado
 * (rótulos de caixas de seleção).
 */
export const FILTER_CHIP_CLASS =
  "shrink-0 cursor-pointer border border-paper/30 px-3 py-2 text-xs uppercase hover:border-accent aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-ink has-checked:border-accent has-checked:bg-accent has-checked:text-ink";

/** Link pequeno em maiúsculas que leva a outra página ("Ver mais", links de voltar). */
export const NAV_LINK_CLASS =
  "inline-flex items-center gap-2 text-xs uppercase text-muted underline-offset-4 hover:text-accent hover:underline";

/** Raiz de um card em um grid; `reveal` o faz aparecer gradualmente com a rolagem. */
export const CARD_CLASS = "reveal flex flex-col overflow-hidden";

export const LIST_ARROW_CLASS =
  "size-5 shrink-0 text-paper transition-colors group-hover:text-accent";

/** Nota em destaque: estados vazios e avisos curtos (Notice.astro e as ilhas). */
export const NOTICE_CLASS =
  "border-l-2 border-accent bg-card px-5 py-4 text-sm text-paper/70";
