/**
 * Posição de rolagem a partir da qual a barra pode deslizar para fora: abaixo do hero da página (marcado com
 * `data-hero`), ou uma tela abaixo nas páginas sem hero.
 */
function hideBarAfter(): number {
  const hero = document.querySelector<HTMLElement>("[data-hero]");
  return hero
    ? hero.getBoundingClientRect().bottom + window.scrollY
    : window.innerHeight;
}

/**
 * O cabeçalho do site (Header.astro) flutua quando a página rola, desliza para fora ao rolar para baixo depois do hero
 * e abre o menu mobile.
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
    // Ignora deslocamentos muito pequenos para que o tremor do trackpad não faça a barra piscar.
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
