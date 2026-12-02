/**
 * Passa a posição do ponteiro para o brilho do `card-spotlight` (styles.css). Um único listener no documento cobre
 * todos os cards, inclusive os adicionados por trocas de página posteriores.
 */
export function initSpotlight(): void {
  document.addEventListener("pointermove", (event) => {
    const card = (event.target as Element | null)?.closest<HTMLElement>(
      ".card-spotlight",
    );
    if (!card) return;
    const { left, top } = card.getBoundingClientRect();
    card.style.setProperty("--spot-x", `${event.clientX - left}px`);
    card.style.setProperty("--spot-y", `${event.clientY - top}px`);
  });
}
