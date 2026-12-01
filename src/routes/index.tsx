import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, Clock3, MapPin, Code2, Box, Users } from "lucide-react";
import heroPhoto from "@/assets/hero-reitoria-ufpa.jpg";
import { Button } from "@/components/ui/button";
import ReactMarkdown from "react-markdown";
import { Cover } from "@/components/site/Shell";
import { BinaryRainBackground } from "@/components/site/BinaryRainBackground";
import { acervo, avisos, fmtDate, manuais, projetos, proximosEventos } from "@/lib/content";

import { PortalHomeNews, PortalHomeOpportunities } from "@/components/site/PortalHome";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Ciência da Computação UFPA | CACC — Centro Acadêmico" },
      {
        name: "description",
        content:
          "Portal do Centro Acadêmico de Ciência da Computação da UFPA, em Belém. Eventos, vida acadêmica, oportunidades, notícias e manuais para estudantes.",
      },
      { property: "og:title", content: "CACC — Ciência da Computação UFPA" },
      {
        property: "og:description",
        content:
          "Notícias, eventos, oportunidades e informações acadêmicas para estudantes de Ciência da Computação da UFPA.",
      },
      { property: "og:url", content: "https://ufpacacc.com/" },
      { property: "og:image", content: "https://ufpacacc.com/favicon-512x512.png" },
    ],
    links: [{ rel: "canonical", href: "https://ufpacacc.com/" }],
  }),
  component: Home,
});

function Home() {
  const [main, ...rest] = proximosEventos;
  const featuredSummary = main ? getEventSummary(main.body) : "";
  const aviso = avisos[0];
  const destaques = projetos.slice(0, 4);
  const materiais = [
    ...manuais.map((m) => ({
      key: "m" + m.slug,
      type: "Manual",
      title: m.title,
      to: "/manuais/$slug" as const,
      slug: m.slug,
      href: "",
    })),
    ...acervo.map((r) => ({
      key: "a" + r.slug,
      type: r.type,
      title: r.title,
      to: null,
      slug: "",
      href: r.url,
    })),
  ].slice(0, 6);

  return (
    <>
      {/* Capa */}
      <section
        data-hero
        className="home-cover relative isolate -mt-(--header-h) flex min-h-[75svh] flex-col overflow-hidden pt-(--header-h)"
      >
        <img
          src={heroPhoto}
          alt=""
          aria-hidden="true"
          fetchPriority="high"
          className="pointer-events-none absolute inset-0 -z-10 size-full object-cover object-[70%_center] saturate-50"
        />
        {/* Heavy, even veil: the photo is only a hint of place, so the binary rain and the content lead. It deepens
            at the bottom to meet the notice band. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-b from-ink/92 via-ink/94 to-ink/98"
        />
        <BinaryRainBackground />

        <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-4 py-10 text-center md:px-8 md:py-12">
          {/* The name is only for screen readers and search engines: visually the mascot stands for it. */}
          <h1 className="sr-only">Centro Acadêmico de Ciência da Computação da UFPA</h1>
          {/* Tilted like a sticker; float and hover use translate vs rotate/scale, so they never fight.
              The negative bottom margin cancels the PNG's transparent bottom band (~18% of its height). */}
          <img
            src="/favicon-512x512.png"
            alt="Mascote do CACC"
            width={512}
            height={512}
            className="-mb-8 w-52 animate-float rotate-12 hero-image-shadow transition-[rotate,scale] duration-300 hover:rotate-0 hover:scale-105 sm:-mb-10 sm:w-64 md:-mb-12 md:w-80"
          />
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-paper/75 hero-text-halo">
            Eventos, projetos e tudo o que você precisa saber para sobreviver ao curso. Feito por e
            para estudantes de Computação da UFPA.
          </p>
          <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-center sm:gap-4">
            <Button asChild size="cta" className="w-full sm:w-auto">
              <Link to="/gestao">
                Conhecer o CACC <ArrowUpRight />
              </Link>
            </Button>
            <Button asChild variant="outline" size="cta" className="w-full sm:w-auto">
              <Link to="/eventos">
                Próximos eventos <ArrowUpRight />
              </Link>
            </Button>
          </div>
        </div>

        {/* CC BY 2.0 requires crediting the author wherever the photo is shown. */}
        <p className="absolute right-4 bottom-3 text-xs text-paper/60 md:right-8">
          Foto:{" "}
          <a
            href="https://commons.wikimedia.org/wiki/File:Reitoria_ufpa.jpg"
            target="_blank"
            rel="noreferrer"
            className="underline hover:text-paper"
          >
            Luiz Pantoja
          </a>
          ,{" "}
          <a
            href="https://creativecommons.org/licenses/by/2.0/"
            target="_blank"
            rel="noreferrer"
            className="underline hover:text-paper"
          >
            CC BY 2.0
          </a>
        </p>
      </section>

      {/* Aviso */}
      {aviso && (
        <section
          className={`notice-band ${aviso.important ? "bg-violet text-ink" : "bg-neon text-ink"}`}
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-5 md:flex-row md:items-center md:gap-8 md:px-8">
            <span className="tag self-start border border-ink px-4 text-ink md:self-center">
              ATENÇÃO
            </span>
            <p className="display text-3xl md:text-4xl">{aviso.title}</p>
            <div className="min-w-0 text-xs md:ml-auto md:max-w-sm [&_a]:break-words">
              <ReactMarkdown
                components={{
                  a: ({ href, children }) => (
                    <a
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold underline hover:opacity-70"
                    >
                      {children}
                    </a>
                  ),
                }}
              >
                {aviso.body.trim()}
              </ReactMarkdown>
            </div>
          </div>
        </section>
      )}

      <PortalHomeNews />

      {/* Eventos */}
      <section className="mx-auto max-w-7xl px-4 py-12 md:px-8">
        <SectionTitle n="02" title="Próximos eventos" to="/eventos" />
        {main ? (
          <div className="grid gap-5 md:grid-cols-12">
            <a
              href={main.url || undefined}
              target="_blank"
              rel="noreferrer"
              className="group grid min-w-0 overflow-hidden border border-paper/45 md:col-span-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:h-[430px]"
            >
              <div className="relative aspect-square min-h-[260px] w-full overflow-hidden bg-[#16121b] md:aspect-auto md:h-full md:min-h-[345px] lg:min-h-0">
                {/* Fundo desfocado para preencher espaços */}
                <img
                  src={main.image}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 h-full w-full scale-110 object-cover opacity-25 blur-xl"
                />

                {/* Imagem inteira, sem cortes */}
                <img
                  src={main.image}
                  alt={main.title}
                  className="absolute inset-0 h-full w-full object-contain"
                />
              </div>

              <div className="relative flex min-w-0 flex-col bg-card p-5 text-paper md:min-h-[345px] md:p-5 lg:min-h-0 lg:p-6">
                {/* Data, categoria e título: hierarquia editorial da referência */}
                <DateBlock date={main.date} />
                <p className="tag mt-2 self-start bg-violet px-2 py-1 text-xs font-semibold text-ink">
                  {main.category}
                </p>
                <h3 className="font-title mt-3 max-w-[12ch] text-[clamp(2rem,3vw,2.6rem)] font-bold leading-[1.02] tracking-tight group-hover:text-neon">
                  {main.title}
                </h3>

                {/* Informações e resumo na parte inferior do cartão */}
                <div className="mt-auto pt-5">
                  <div className="flex flex-wrap items-center gap-y-2 pr-7 font-mono text-sm leading-snug">
                    <span className="flex items-center gap-2 pr-3">
                      <Clock3 className="size-4 shrink-0" />
                      {main.time}
                    </span>
                    <span className="flex min-w-0 items-center gap-2 border-l border-paper/50 pl-3">
                      <MapPin className="size-4 shrink-0" />
                      <span className="min-w-0 break-words">{main.location}</span>
                    </span>
                  </div>

                  <p className="mt-3 line-clamp-2 max-w-[40ch] pr-7 text-sm leading-snug text-paper/75">
                    {featuredSummary || "Confira as informações completas deste evento."}
                  </p>
                </div>

                <span className="absolute bottom-4 right-4 grid size-7 place-items-center bg-neon text-ink transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
                  <ArrowUpRight className="size-5" />
                </span>
              </div>
            </a>
            <ul className="md:col-span-4 md:border-l md:border-paper/40 md:pl-5">
              {rest.slice(0, 4).map((e) => (
                <li key={e.slug} className="border-t border-paper/45">
                  <a
                    href={e.url || undefined}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-start gap-4 py-5 hover:text-neon"
                  >
                    <span className="display w-16 shrink-0 text-4xl lg:text-[2.75rem]">
                      {(fmtDate(e.date) as any).day}
                    </span>
                    <span>
                      <span className="font-mono text-xs uppercase text-violet">
                        {(fmtDate(e.date) as any).month} · {e.category}
                      </span>
                      <span className="font-title block text-lg font-semibold leading-snug">
                        {e.title}
                      </span>
                    </span>
                  </a>
                </li>
              ))}
              {rest.length === 0 && (
                <li className="border-t border-paper/45 py-4 text-sm text-muted-foreground">
                  Mais eventos em breve.
                </li>
              )}
            </ul>
          </div>
        ) : (
          <p className="text-muted-foreground">Nenhum evento agendado no momento.</p>
        )}
      </section>

      <PortalHomeOpportunities />

      {/* Projetos */}
      <section className="bg-background">
        <div className="mx-auto max-w-7xl px-4 py-12 md:px-8">
          <SectionTitle n="04" title="Feito por aqui" to="/projetos" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {destaques.map((p, i) => (
              <a
                key={p.slug}
                href={p.url || undefined}
                target="_blank"
                rel="noreferrer"
                className={`project-card group relative flex min-h-64 flex-col border border-paper/45 p-5 ${i % 2 ? "project-card-alt" : ""}`}
              >
                {p.image ? (
                  <div className="relative mb-3 aspect-[5/2] w-full overflow-hidden bg-[#15131d]">
                    <img
                      src={p.image}
                      alt=""
                      aria-hidden="true"
                      className="absolute inset-0 h-full w-full scale-110 object-cover opacity-20 blur-xl"
                      loading="lazy"
                    />
                    <img
                      src={p.image}
                      alt={p.title}
                      className="absolute inset-0 h-full w-full object-contain p-2"
                      loading="lazy"
                    />
                  </div>
                ) : (
                  <span className="text-neon">
                    {i % 3 === 0 ? (
                      <Code2 className="size-8" />
                    ) : i % 3 === 1 ? (
                      <Box className="size-8" />
                    ) : (
                      <Users className="size-8" />
                    )}
                  </span>
                )}
                <h3 className="font-title mt-4 text-2xl font-bold leading-tight group-hover:text-neon">
                  {p.title}
                </h3>
                <p className="mt-3 text-xs leading-relaxed text-paper/80">{p.description}</p>
                <p className="mt-auto pt-4 pr-8 font-mono text-[0.6rem] uppercase text-paper/50">
                  {p.author}
                </p>
                <span className="absolute bottom-4 right-4 grid size-7 place-items-center bg-neon text-ink">
                  <ArrowUpRight className="size-5" />
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Materiais */}
      <section className="bg-ink text-paper">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 md:grid-cols-[1fr_2fr] md:px-8">
          <div>
            <p className="font-mono text-xs text-neon">06 / ACERVO</p>
            <h2 className="display mt-2 text-6xl">Últimos materiais</h2>
            <div className="mt-6 flex gap-4 text-sm">
              <Link to="/vida-academica" className="link-under">
                Vida Acadêmica
              </Link>
            </div>
          </div>
          <ul>
            {materiais.map((m) => {
              const inner = (
                <>
                  <span
                    className={`tag w-24 shrink-0 text-center ${m.to ? "bg-coral text-ink" : "bg-neon text-ink"}`}
                  >
                    {m.type}
                  </span>
                  <span className="flex-1 text-lg">{m.title}</span>
                  <ArrowUpRight className="shrink-0 opacity-50" />
                </>
              );
              return (
                <li key={m.key} className="border-t border-paper/20">
                  {m.to ? (
                    <Link
                      to={m.to}
                      params={{ slug: m.slug }}
                      className="flex items-center gap-4 py-4 hover:text-neon"
                    >
                      {inner}
                    </Link>
                  ) : (
                    <a
                      href={m.href}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-4 py-4 hover:text-neon"
                    >
                      {inner}
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </>
  );
}

export function SectionTitle({
  n,
  title,
  to,
}: {
  n: string;
  title: string;
  to: "/eventos" | "/projetos";
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-paper/45 pb-3">
      <h2 className="display text-4xl md:text-5xl">
        <span className="mb-1 block font-mono text-sm text-violet">{n}</span>
        {title}
      </h2>
      <Link to={to} className="shrink-0 font-mono text-[0.65rem] uppercase text-violet link-under">
        Ver todos os {to === "/eventos" ? "eventos" : "projetos"} →
      </Link>
    </div>
  );
}

function DateBlock({ date }: { date: string }) {
  const d = fmtDate(date) as any;
  return (
    <div className="flex items-end gap-2 text-neon">
      <span className="display text-[4.5rem] leading-[0.85] lg:text-[5rem]">{d.day}</span>
      <span className="pb-1 font-mono text-sm uppercase leading-tight text-neon">
        {d.month}
        <br />
        {d.year}
      </span>
    </div>
  );
}

/** Extract a short real excerpt from the event's existing Markdown body. */
function getEventSummary(body: string): string {
  const paragraph = body
    .split(/\r?\n\s*\r?\n/)
    .map((part) => part.trim())
    .find((part) => part && !/^(?:#{1,6}\s|>|[-*+]\s|\d+\.\s|```|!\[|<)/.test(part));

  return (paragraph ?? "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_`~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
