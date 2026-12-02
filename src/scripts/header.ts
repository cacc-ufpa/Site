/** Scroll position past which the bar may slide away: below the page hero (marked `data-hero`), or one screen down on pages without one. */
function hideBarAfter(): number {
  const hero = document.querySelector<HTMLElement>("[data-hero]");
  return hero
    ? hero.getBoundingClientRect().bottom + window.scrollY
    : window.innerHeight;
}

/**
 * The site header (Header.astro) floats once the page scrolls, slides away while scrolling down past the hero and
 * opens the mobile menu.
 */
export function initHeader(): () => void {
  const header = document.querySelector<HTMLElement>(".site-header");
  const toggle = header?.querySelector<HTMLButtonElement>("[data-menu-toggle]");
  const menu = header?.querySelector<HTMLElement>("[data-menu]");
  if (!header || !toggle || !menu) return () => {};
  let open = false;
  let hidden = false;
  let lastY = window.scrollY;

  const flag = (name: string, on: boolean) =>
    on ? header.setAttribute(name, "") : header.removeAttribute(name);
  const render = () => {
    flag("data-hidden", hidden && !open);
    flag("data-menu-open", open);
    menu.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
  };

  const onScroll = () => {
    const y = window.scrollY;
    flag("data-floating", y > 8);
    // Ignore tiny deltas so trackpad jitter doesn't flicker the bar.
    if (Math.abs(y - lastY) < 6) return;
    hidden = y > lastY && y >= hideBarAfter();
    lastY = y;
    render();
  };
  const onToggle = () => {
    open = !open;
    render();
  };

  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  toggle.addEventListener("click", onToggle);
  return () => {
    window.removeEventListener("scroll", onScroll);
    toggle.removeEventListener("click", onToggle);
  };
}
