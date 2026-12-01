import { Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  CalendarDays,
  Clock3,
  MapPin,
  Trophy,
  UserRound,
  UsersRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { DecodeText } from "@/components/site/DecodeText";
import { materialIcon } from "@/components/site/material-icon";
import { followPointer } from "@/components/site/spotlight";
import {
  CardArrow,
  CardMeta,
  ContainedImage,
  Cover,
} from "@/components/site/Shell";
import type { Evento, Manual, Projeto, Recurso } from "@/lib/content";
import {
  dataPtBr,
  type Noticia,
  type Oportunidade,
  type PaginaAcademica,
} from "@/lib/portal-content";

const CARD = "reveal flex flex-col overflow-hidden";
const LIST_ARROW =
  "size-5 shrink-0 text-paper transition-colors group-hover:text-neon";

/**
 * Opens `href` in a new tab. Without `href` it renders a plain block: the card keeps the shared spotlight hover,
 * but there is no arrow and list rows don't highlight, since nothing happens on click.
 */
export function ExternalLink({
  href,
  spotlight = false,
  className = "",
  children,
}: {
  href: string;
  spotlight?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const onPointerMove = spotlight ? followPointer : undefined;
  const spotlightClass = spotlight ? "card-spotlight" : "";
  if (!href) {
    return (
      <div
        onPointerMove={onPointerMove}
        className={`${spotlightClass} ${className}`}
      >
        {children}
      </div>
    );
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      onPointerMove={onPointerMove}
      className={`group ${spotlightClass} ${className}`}
    >
      {children}
    </a>
  );
}

/** Extracts a short real excerpt from the event's Markdown body. */
function eventSummary(body: string): string {
  const paragraph = body
    .split(/\r?\n\s*\r?\n/)
    .map((part) => part.trim())
    .find(
      (part) => part && !/^(?:#{1,6}\s|>|[-*+]\s|\d+\.\s|```|!\[|<)/.test(part),
    );

  return (paragraph ?? "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_`~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function EventInfo({
  event,
  withOrganizer = false,
}: {
  event: Evento;
  withOrganizer?: boolean;
}) {
  return (
    <ul className="flex flex-col gap-2 text-sm leading-snug">
      <li className="flex items-center gap-2">
        <CalendarDays aria-hidden="true" className="size-4 shrink-0" />
        <time dateTime={event.date} className="tabular-nums">
          {dataPtBr(event.date)}
        </time>
      </li>
      {event.time && (
        <li className="flex items-center gap-2">
          <Clock3 aria-hidden="true" className="size-4 shrink-0" />
          {event.time}
        </li>
      )}
      {event.location && (
        <li className="flex min-w-0 items-center gap-2">
          <MapPin aria-hidden="true" className="size-4 shrink-0" />
          <span className="min-w-0 break-words">{event.location}</span>
        </li>
      )}
      {withOrganizer && event.organizer && (
        <li className="flex min-w-0 items-center gap-2">
          <UsersRound aria-hidden="true" className="size-4 shrink-0" />
          <span className="min-w-0 break-words">{event.organizer}</span>
        </li>
      )}
    </ul>
  );
}

export function FeaturedEvent({
  event,
  className = "",
}: {
  event: Evento;
  className?: string;
}) {
  return (
    <ExternalLink
      href={event.url}
      spotlight
      className={`reveal grid min-w-0 overflow-hidden md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:h-[430px] ${className}`}
    >
      {event.image ? (
        <ContainedImage
          src={event.image}
          alt={event.title}
          className="aspect-square min-h-[260px] w-full bg-card md:aspect-auto md:h-full md:min-h-[345px] lg:min-h-0"
        />
      ) : (
        <Cover
          src=""
          alt={event.title}
          className="aspect-square w-full md:aspect-auto md:h-full"
        />
      )}
      <div className="card-surface relative flex min-w-0 flex-col p-5 text-paper md:min-h-[345px] lg:min-h-0 lg:p-6">
        <CardMeta label={event.category} highlight="always" />
        <h3 className="display mt-3 max-w-[12ch] text-display-md">
          <DecodeText>{event.title}</DecodeText>
        </h3>
        <p className="mt-3 line-clamp-3 max-w-[40ch] pr-7 text-sm text-paper/70">
          {eventSummary(event.body) ||
            "Confira as informações completas deste evento."}
        </p>
        <div className="mt-5 pr-7">
          <EventInfo event={event} />
        </div>
        {event.url && <CardArrow />}
      </div>
    </ExternalLink>
  );
}

export function EventCard({ event }: { event: Evento }) {
  return (
    <ExternalLink href={event.url} spotlight className={CARD}>
      {event.image && (
        <ContainedImage
          src={event.image}
          alt={event.title}
          className="aspect-[4/3] w-full bg-ink"
        />
      )}
      <div className="card-surface flex grow flex-col p-5">
        <CardMeta label={event.category} highlight="always" />
        <h3 className="mt-3 text-2xl font-bold leading-tight">
          <DecodeText>{event.title}</DecodeText>
        </h3>
        <div className="mt-auto pt-5 pr-8">
          <EventInfo event={event} />
        </div>
        {event.url && <CardArrow />}
      </div>
    </ExternalLink>
  );
}

export function EventListItem({ event }: { event: Evento }) {
  return (
    <li className="reveal border-t border-divider">
      <ExternalLink href={event.url} className="block py-5">
        <CardMeta label={event.category} date={event.date} highlight="hover" />
        <div className="mt-2 flex items-start justify-between gap-4">
          <span className="text-lg font-semibold leading-snug transition-colors group-hover:text-neon">
            <DecodeText>{event.title}</DecodeText>
          </span>
          {event.url && (
            <ArrowUpRight
              aria-hidden="true"
              className={`mt-0.5 ${LIST_ARROW}`}
            />
          )}
        </div>
      </ExternalLink>
    </li>
  );
}

export function NewsCard({ noticia }: { noticia: Noticia }) {
  return (
    <Link
      to="/noticias/$slug"
      params={{ slug: noticia.slug }}
      onPointerMove={followPointer}
      className={`group card-spotlight ${CARD} min-h-60`}
    >
      {noticia.image && (
        <img
          src={noticia.image}
          alt=""
          className="aspect-[16/8] w-full object-cover"
          loading="lazy"
        />
      )}
      <div className="card-surface flex grow flex-col p-5">
        <CardMeta
          label={noticia.category}
          date={noticia.date}
          highlight="always"
        />
        <h3 className="mt-3 text-2xl font-bold leading-tight">
          <DecodeText>{noticia.title}</DecodeText>
        </h3>
        <p className="mt-3 text-sm text-paper/70">{noticia.description}</p>
        <CardArrow placement="below" />
      </div>
    </Link>
  );
}

export function OpportunityCard({ item }: { item: Oportunidade }) {
  return (
    <ExternalLink
      href={item.url}
      spotlight
      className={`${CARD} card-surface p-5`}
    >
      <CardMeta
        label={item.category}
        date={item.deadline}
        dateLabel="Prazo"
        highlight="always"
      />
      <h3 className="mt-3 text-2xl font-bold leading-tight">
        <DecodeText>{item.title}</DecodeText>
      </h3>
      <p className="mt-3 text-sm text-paper/70">
        {item.description || item.organization}
      </p>
      {item.url && <CardArrow placement="below" />}
    </ExternalLink>
  );
}

export function ProjectCard({
  project,
  alt = false,
}: {
  project: Projeto;
  alt?: boolean;
}) {
  return (
    <ExternalLink
      href={project.url}
      spotlight
      className={`reveal project-card flex min-h-60 flex-col overflow-hidden ${alt ? "project-card-alt" : ""}`}
    >
      {project.image && (
        <ContainedImage
          src={project.image}
          alt={project.title}
          className="aspect-[16/8] w-full"
        />
      )}
      <div className="flex grow flex-col p-5">
        <CardMeta label={project.author} icon={UserRound} highlight="always" />
        <h3 className="mt-3 text-2xl font-bold leading-tight">
          <DecodeText>{project.title}</DecodeText>
        </h3>
        <p className="mt-3 text-sm text-paper/70">{project.description}</p>
        {project.url && <CardArrow placement="below" />}
      </div>
    </ExternalLink>
  );
}

export function FeaturedProjectCard({ project }: { project: Projeto }) {
  return (
    <ExternalLink
      href={project.url}
      spotlight
      className="reveal project-card project-card-featured grid items-center gap-6 overflow-hidden p-5 md:grid-cols-[auto_1fr] md:gap-8"
    >
      {project.image ? (
        <ContainedImage
          src={project.image}
          alt={project.title}
          className="aspect-square w-40"
        />
      ) : (
        <Cover src="" alt={project.title} className="aspect-square w-40" />
      )}
      <div className="flex h-full flex-col">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <CardMeta label="Projeto do mês" icon={Trophy} highlight="always" />
          <CardMeta
            label={project.author}
            icon={UserRound}
            highlight="always"
          />
        </div>
        <h2 className="display mt-3 text-display-md">
          <DecodeText>{project.title}</DecodeText>
        </h2>
        <p className="mt-2 max-w-xl text-sm text-paper/70">
          {project.description}
        </p>
        {project.url && <CardArrow placement="below" />}
      </div>
    </ExternalLink>
  );
}

export function AcademicPageCard({ pagina }: { pagina: PaginaAcademica }) {
  return (
    <Link
      to="/vida-academica/$slug"
      params={{ slug: pagina.slug }}
      onPointerMove={followPointer}
      className={`group card-spotlight ${CARD} card-surface p-5`}
    >
      <CardMeta label={pagina.category} highlight="always" />
      <h3 className="mt-3 text-xl font-bold leading-tight">
        <DecodeText>{pagina.title}</DecodeText>
      </h3>
      <p className="mt-3 text-sm text-paper/70">{pagina.description}</p>
      <CardArrow placement="below" />
    </Link>
  );
}

export function MaterialCard({ recurso }: { recurso: Recurso }) {
  return (
    <ExternalLink href={recurso.url} spotlight className={`${CARD} min-h-60`}>
      {recurso.image && (
        <img
          src={recurso.image}
          alt=""
          className="aspect-[16/8] w-full object-contain p-4"
          loading="lazy"
        />
      )}
      <div className="card-surface flex grow flex-col p-5">
        <CardMeta
          label={recurso.type}
          icon={materialIcon(recurso.type)}
          highlight="always"
        />
        <h3 className="mt-3 text-xl font-bold leading-tight">
          <DecodeText>{recurso.title}</DecodeText>
        </h3>
        <p className="mt-3 text-sm text-paper/70">{recurso.description}</p>
        <CardArrow placement="below" />
      </div>
    </ExternalLink>
  );
}

export function ManualListItem({ manual }: { manual: Manual }) {
  return (
    <li className="reveal border-t border-divider">
      <Link
        to="/manuais/$slug"
        params={{ slug: manual.slug }}
        className="group flex items-start justify-between gap-4 py-4"
      >
        <span>
          <span className="block text-lg font-semibold leading-snug transition-colors group-hover:text-neon">
            <DecodeText>{manual.title}</DecodeText>
          </span>
          <span className="mt-1 block text-sm text-paper/70">
            {manual.description}
          </span>
        </span>
        <ArrowUpRight aria-hidden="true" className={`mt-0.5 ${LIST_ARROW}`} />
      </Link>
    </li>
  );
}

/** Row of a compact index list (latest materials, event archive): label column, title and, when linked, arrow. */
export function ListRowContent({
  icon: Icon,
  label,
  title,
  linked = true,
}: {
  icon: LucideIcon;
  label: string;
  title: string;
  linked?: boolean;
}) {
  return (
    <span className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 py-4 sm:grid-cols-[10rem_1fr_auto]">
      <span className="col-span-2 inline-flex items-center gap-2 text-sm uppercase text-violet transition-colors group-hover:text-neon sm:col-span-1">
        <Icon aria-hidden="true" className="size-4 shrink-0" />
        {label}
      </span>
      <span className="text-lg transition-colors group-hover:text-neon">
        <DecodeText>{title}</DecodeText>
      </span>
      {linked && <ArrowUpRight aria-hidden="true" className={LIST_ARROW} />}
    </span>
  );
}
