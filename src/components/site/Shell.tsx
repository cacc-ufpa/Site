import { Link, useMatches } from "@tanstack/react-router";
import { useEffect, useId, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  Menu,
  X,
  Code2,
  Tag,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { DecodeText } from "@/components/site/DecodeText";
import { LifeBackground } from "@/components/site/LifeBackground";
import { site } from "@/lib/content";
import { dataPtBr } from "@/lib/portal-content";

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
  return hero
    ? hero.getBoundingClientRect().bottom + window.scrollY
    : window.innerHeight;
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
          <nav
            aria-label="Principal (celular)"
            className="border-t border-divider xl:hidden"
          >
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
            Portal do Centro Acadêmico de Ciência da Computação. Feito pela
            comunidade, para a comunidade.
          </p>
          <p className="mt-2 text-xs text-paper/50">
            Gestão Linus Torvalds {site.gestao_periodo}
          </p>
        </div>
        <a
          href="https://ufpa.br"
          target="_blank"
          rel="noreferrer"
          className="ml-auto shrink-0"
        >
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
  className = "",
}: {
  label: string;
  className?: string;
}) {
  return (
    <div
      className={`placeholder-art grid-paper relative flex overflow-hidden border border-border bg-deep p-5 text-neon ${className}`}
      role="img"
      aria-label={`Sem imagem: ${label}`}
    >
      <Code2
        className="m-auto size-16 text-neon"
        strokeWidth={1}
        aria-hidden="true"
      />
    </div>
  );
}

export function Cover({
  src,
  alt,
  className = "",
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  return src ? (
    <img
      src={src}
      alt={alt}
      className={`object-cover ${className}`}
      loading="lazy"
    />
  ) : (
    <Placeholder label={alt} className={className} />
  );
}

/** Small uppercase link that leads to another page ("Ver mais", back links). */
const NAV_LINK =
  "inline-flex items-center gap-2 text-xs uppercase text-violet underline-offset-4 hover:text-neon hover:underline";

const HIGHLIGHT_LABEL = "font-semibold normal-case text-neon";

// Only the label is highlighted so the date stays gray; list rows light up the whole row on hover instead.
const CARD_META_STYLE = {
  none: { row: "text-xs", label: "" },
  hover: {
    row: "text-sm transition-colors group-hover:text-neon",
    label: HIGHLIGHT_LABEL,
  },
  always: { row: "text-sm", label: HIGHLIGHT_LABEL },
};

export function CardMeta({
  label,
  icon: Icon = Tag,
  date,
  dateLabel,
  highlight = "none",
}: {
  label: string;
  icon?: LucideIcon;
  date?: string | undefined;
  dateLabel?: string;
  highlight?: keyof typeof CARD_META_STYLE;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-3 uppercase text-violet ${CARD_META_STYLE[highlight].row}`}
    >
      <span
        className={`inline-flex min-w-0 items-center gap-1.5 ${CARD_META_STYLE[highlight].label}`}
      >
        {/* Sized in em so icons follow the row, which is larger on cards than on detail pages. */}
        <Icon aria-hidden="true" className="size-[1.15em] shrink-0" />
        {label}
      </span>
      {date && (
        <time
          dateTime={date}
          className="inline-flex shrink-0 items-center gap-1.5 tabular-nums"
        >
          <CalendarDays aria-hidden="true" className="size-[1.15em] shrink-0" />
          {dateLabel && `${dateLabel} `}
          {dataPtBr(date)}
        </time>
      )}
    </div>
  );
}

export function CardArrow({
  placement = "corner",
}: {
  placement?: "corner" | "below";
}) {
  const arrow = (
    <span
      aria-hidden="true"
      className={`grid size-7 place-items-center text-paper ${placement === "corner" ? "absolute right-4 bottom-4" : ""}`}
    >
      <ArrowUpRight className="size-5" />
    </span>
  );
  return placement === "corner" ? (
    arrow
  ) : (
    <div className="mt-auto flex justify-end pt-4">{arrow}</div>
  );
}

type SectionPath =
  "/eventos" | "/projetos" | "/noticias" | "/oportunidades" | "/vida-academica";

/** Display title over a rule, shared by page and section headings so both read as one system. */
function TitleBar({
  as: Heading,
  title,
  className = "",
  children,
}: {
  as: "h1" | "h2";
  title: string;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div
      className={`flex flex-wrap items-end justify-between gap-4 border-b border-divider pb-4 ${className}`}
    >
      <Heading className="display text-display-md">
        <DecodeText>{title}</DecodeText>
      </Heading>
      {children}
    </div>
  );
}

export function SectionHeader({
  title,
  to,
  action,
}: {
  title: string;
  to?: SectionPath;
  /** Rendered on the title row in place of the "Ver mais" link. */
  action?: ReactNode;
}) {
  return (
    <TitleBar as="h2" title={title} className="reveal mb-(--section-y)">
      {action ??
        (to && (
          <Link to={to} className={`${NAV_LINK} shrink-0`}>
            Ver mais<span className="sr-only">: {title}</span>
            <ArrowUpRight aria-hidden="true" className="size-4" />
          </Link>
        ))}
    </TitleBar>
  );
}

export type BackPath = "/noticias" | "/vida-academica";

export function BackLink({ to, label }: { to: BackPath; label: string }) {
  return (
    <Link to={to} className={NAV_LINK}>
      <ArrowLeft aria-hidden="true" className="size-4" />
      {label}
    </Link>
  );
}

export function PageHead({
  title,
  action,
  children,
}: {
  title: string;
  /** Rendered on the title row, aligned right. */
  action?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-4 pt-12 md:px-8 md:pt-20">
        <TitleBar as="h1" title={title}>
          {action}
        </TitleBar>
        {children && (
          <div className="mt-4 text-sm text-paper/70">{children}</div>
        )}
      </div>
    </section>
  );
}

/** Shared look of filter controls: outlined at rest, filled with the accent when on. */
const filterChipClass = (active: boolean) =>
  `shrink-0 border px-3 py-2 text-xs uppercase ${active ? "border-neon bg-neon text-ink" : "border-paper/30 hover:border-neon"}`;

export function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={filterChipClass(active)}
    >
      {children}
    </button>
  );
}

/** On/off filter styled as a filter chip, with a square check box in front of the label. */
export function FilterCheckbox({
  checked,
  onCheckedChange,
  className = "",
  children,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  className?: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <label
      htmlFor={id}
      className={`inline-flex cursor-pointer items-center gap-2 ${filterChipClass(checked)} ${className}`}
    >
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={(value) => onCheckedChange(value === true)}
        className="size-3.5 rounded-none border-paper/60 shadow-none data-[state=checked]:border-ink data-[state=checked]:bg-ink data-[state=checked]:text-neon [&_svg]:size-3"
      />
      {children}
    </label>
  );
}

/** Highlighted note: empty-state messages and short page notices share this one look. */
export function Notice({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p
      className={`border-l-2 border-neon bg-card px-5 py-4 text-sm text-paper/70 ${className}`}
    >
      {children}
    </p>
  );
}

/* Shows the whole image (no cropping) and fills the leftover space with a blurred copy of it. */
export function ContainedImage({
  src,
  alt,
  className = "",
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <img
        src={src}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full scale-110 object-cover opacity-20 blur-xl"
        loading="lazy"
      />
      <img
        src={src}
        alt={alt}
        className="absolute inset-0 h-full w-full object-contain"
        loading="lazy"
      />
    </div>
  );
}
