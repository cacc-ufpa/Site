/**
 * Feeds the pointer position to the `card-spotlight` glow (styles.css). One listener on the document covers every
 * card, including those added by later page changes.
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
