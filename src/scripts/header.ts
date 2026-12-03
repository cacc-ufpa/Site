import { isCurrentPage, isNavActive } from "@/lib/nav";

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
 * e abre o menu mobile. O link da página aberta não faz nada: navegar para ela de novo repetiria as transições.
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
    // Abre e fecha o menu de uma vez, sem a transição da barra. O estilo é calculado ainda sem transição, então
    // devolvê-la logo depois não anima a mudança.
    flag("data-menu-toggling", true);
    render();
    void header.offsetHeight;
    flag("data-menu-toggling", false);
  };
  const onLinkClick = (event: MouseEvent) => {
    const link = (event.target as Element).closest("a");
    const plainClick =
      event.button === 0 &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      !event.altKey;
    if (
      !link ||
      !plainClick ||
      !isCurrentPage(link.getAttribute("href") ?? "", location.pathname)
    )
      return;
    // O ClientRouter ignora cliques já cancelados.
    event.preventDefault();
    open = false;
    render();
  };

  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  toggle.addEventListener("click", onToggle);
  header.addEventListener("click", onLinkClick);
  return () => {
    window.removeEventListener("scroll", onScroll);
    toggle.removeEventListener("click", onToggle);
    header.removeEventListener("click", onLinkClick);
  };
}

/**
 * Marca a aba de destino assim que a troca de página começa, sem esperar a página nova chegar: quando ela ainda
 * precisa da rede, o clique já tem uma resposta visível. O sublinhado desliza até a nova aba aqui, e a view transition
 * depois o encontra no mesmo lugar nas duas páginas.
 */
export function initActiveNavOnNavigation(): void {
  document.addEventListener("astro:before-preparation", (event) => {
    const { pathname } = event.to;
    document
      .querySelectorAll<HTMLAnchorElement>(".site-header nav a")
      .forEach((link) => {
        if (isNavActive(link.getAttribute("href") ?? "", pathname))
          link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
      });

    const underline = document.querySelector<HTMLElement>(".nav-underline");
    if (!underline) return;
    const target = [
      ...document.querySelectorAll<HTMLElement>("[data-nav-label]"),
    ].find((label) => isNavActive(label.dataset.navLabel ?? "", pathname));
    if (!target) {
      underline.remove();
      return;
    }
    slideInto(underline, target);
  });
}

function slideInto(underline: HTMLElement, target: HTMLElement): void {
  const from = underline.getBoundingClientRect();
  target.append(underline);
  // A regra de movimento reduzido do styles.css desliga só as animações de CSS, não as da Web Animations API.
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const to = underline.getBoundingClientRect();
  if (!to.width) return;
  underline.animate(
    [
      {
        transformOrigin: "left",
        transform: `translateX(${from.left - to.left}px) scaleX(${from.width / to.width})`,
      },
      { transformOrigin: "left", transform: "none" },
    ],
    // Os mesmos da view transition do sublinhado (styles.css).
    { duration: 300, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
  );
}
