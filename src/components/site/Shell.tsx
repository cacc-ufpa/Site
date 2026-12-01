import { Link, useMatches } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Menu, X, Code2 } from "lucide-react";
import { LifeBackground } from "@/components/site/LifeBackground";
import { site } from "@/lib/content";

const NAV = [
  { to: "/", label: "Início" },
  { to: "/eventos", label: "Eventos" },
  { to: "/gestao", label: "Gestão" },
  { to: "/projetos", label: "Projetos" },
  { to: "/lojinha", label: "Lojinha" },
  { to: "/vida-academica", label: "Vida Acadêmica" },
  { to: "/oportunidades", label: "Oportunidades" },
  { to: "/noticias", label: "Notícias" },
] as const;

/** Scroll position past which the bar may slide away: below the page hero (marked `data-hero`), or one screen down on pages without one. */
function hideBarAfter(): number {
  const hero = document.querySelector<HTMLElement>("[data-hero]");
  return hero ? hero.getBoundingClientRect().bottom + window.scrollY : window.innerHeight;
}

/**
 * Path of the page currently on screen. Link's own active state follows the navigation target, which changes as soon
 * as a link is clicked, before the view transition captures the old page; rendered matches change inside it.
 */
function useRenderedPath(): string {
  return useMatches({ select: (matches) => matches.at(-1)?.pathname ?? "" });
}

const isNavActive = (to: string, path: string) =>
  to === "/" ? path === "/" : path === to || path.startsWith(`${to}/`);

export function Header() {
  const renderedPath = useRenderedPath();
  const [open, setOpen] = useState(false);
  const [floating, setFloating] = useState(false);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let lastY = window.scrollY;
    const update = () => {
      const y = window.scrollY;
      setFloating(y > 8);
      // Ignore tiny deltas so trackpad jitter doesn't flicker the bar.
      if (Math.abs(y - lastY) < 6) return;
      setHidden(y > lastY && y >= hideBarAfter());
      lastY = y;
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return (
    <header
      className="site-header"
      data-floating={floating || undefined}
      data-hidden={(hidden && !open) || undefined}
      data-menu-open={open || undefined}
    >
      <div className="site-header-bar">
        <div className="flex h-(--header-h) items-stretch justify-end px-2 xl:justify-center">
          <nav aria-label="Principal" className="hidden xl:flex">
            {NAV.map((i) => (
              <Link
                key={i.to}
                to={i.to}
                className="flex items-center px-3 text-sm font-medium not-data-[status=active]:hover:text-neon"
                activeOptions={{ exact: i.to === "/" }}
              >
                <span className="relative">
                  {i.label}
                  {isNavActive(i.to, renderedPath) && (
                    <span
                      aria-hidden="true"
                      className="nav-underline absolute inset-x-0 -bottom-0.5 h-px bg-neon"
                    />
                  )}
                </span>
              </Link>
            ))}
          </nav>
          <button
            type="button"
            className="flex h-9 w-9 items-center justify-center self-center xl:hidden"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-label={open ? "Fechar menu" : "Abrir menu"}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
        {open && (
          <nav aria-label="Principal (celular)" className="border-t border-divider xl:hidden">
            {NAV.map((i) => (
              <Link
                key={i.to}
                to={i.to}
                onClick={() => setOpen(false)}
                className="block border-b border-divider px-4 py-3 text-paper data-[status=active]:underline data-[status=active]:decoration-neon data-[status=active]:decoration-1 data-[status=active]:underline-offset-4"
                activeOptions={{ exact: i.to === "/" }}
              >
                <span className="display text-display-sm">{i.label}</span>
              </Link>
            ))}
          </nav>
        )}
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="relative isolate overflow-hidden border-t border-divider bg-background text-foreground">
      <LifeBackground />
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-6 px-4 py-8 md:px-8">
        <p className="display shrink-0 text-display-lg text-paper">CACC</p>
        <div>
          <p className="max-w-sm text-sm text-paper/70">
            Portal do Centro Acadêmico de Ciência da Computação. Feito pela comunidade, para a
            comunidade.
          </p>
          <p className="mt-2 text-xs text-paper/50">Gestão Linus Torvalds {site.gestao_periodo}</p>
        </div>
        <a href="https://ufpa.br" target="_blank" rel="noreferrer" className="ml-auto shrink-0">
          <img
            src="/images/ufpa/brasao-ufpa-descritivo-branco.png"
            alt="Universidade Federal do Pará"
            width={621}
            height={330}
            className="h-24 w-auto"
          />
        </a>
      </div>
    </footer>
  );
}

/* Typographic placeholder used when no image has been provided. Never fakes a real photo. */
export function Placeholder({
  label,
  tone = "deep",
  className = "",
}: {
  label: string;
  tone?: "deep" | "violet" | "coral" | "ink" | "neon";
  className?: string;
}) {
  const tones = {
    deep: "bg-deep text-neon",
    violet: "bg-deep text-violet",
    coral: "bg-deep text-neon",
    ink: "bg-ink text-neon",
    neon: "bg-deep text-neon",
  };
  return (
    <div
      className={`placeholder-art grid-paper relative flex flex-col justify-between overflow-hidden border border-border p-5 ${tones[tone]} ${className}`}
      role="img"
      aria-label={`Sem imagem: ${label}`}
    >
      <span className="tag bg-ink/80 text-paper self-start">imagem pendente</span>
      <Code2 className="my-4 size-16 self-center text-neon" strokeWidth={1} aria-hidden="true" />
      <span className="font-title line-clamp-3 text-xl font-bold text-paper">{label}</span>
    </div>
  );
}

export function Cover({
  src,
  alt,
  tone = "deep",
  className = "",
}: {
  src: string;
  alt: string;
  tone?: "deep" | "violet" | "coral" | "ink" | "neon" | undefined;
  className?: string;
}) {
  return src ? (
    <img src={src} alt={alt} className={`object-cover ${className}`} loading="lazy" />
  ) : (
    <Placeholder label={alt} tone={tone} className={className} />
  );
}

export function PageHead({
  n,
  title,
  kicker,
  tone = "paper",
  children,
}: {
  n: string;
  title: string;
  kicker: string;
  tone?: "paper" | "ink" | "neon" | "violet" | "deep";
  children?: React.ReactNode;
}) {
  const tones = {
    paper: "bg-background text-foreground",
    ink: "bg-background text-foreground",
    neon: "bg-background text-foreground",
    violet: "bg-background text-foreground",
    deep: "bg-background text-foreground",
  };
  return (
    <section className={`border-b border-border ${tones[tone]}`}>
      <div className="mx-auto grid max-w-7xl gap-6 px-4 pb-10 pt-12 md:grid-cols-[auto_1fr] md:px-8 md:pt-20">
        <span className="font-mono text-xl text-violet md:text-2xl">{n}</span>
        <div>
          <p className="tag mb-4 text-neon">{kicker}</p>
          <h1 className="display text-6xl md:text-8xl">{title}</h1>
          {children && (
            <div className="mt-6 max-w-2xl text-sm text-muted-foreground">{children}</div>
          )}
        </div>
      </div>
    </section>
  );
}
