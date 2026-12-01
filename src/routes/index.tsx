import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import heroPhoto from "@/assets/hero-reitoria-ufpa.jpg";
import { Button } from "@/components/ui/button";
import ReactMarkdown from "react-markdown";
import { DecodeText } from "@/components/site/DecodeText";
import { SectionHeader } from "@/components/site/Shell";
import {
  EventListItem,
  ExternalLink,
  FeaturedEvent,
  ListRowContent,
  ProjectCard,
} from "@/components/site/Cards";
import { materialIcon } from "@/components/site/material-icon";
import { BinaryRainBackground } from "@/components/site/BinaryRainBackground";
import { Mural } from "@/components/site/Mural";
import { acervo, avisos, manuais, projetos, proximosEventos } from "@/lib/content";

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
          className={`reveal notice-band ${aviso.important ? "bg-violet text-ink" : "bg-neon text-ink"}`}
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-5 md:flex-row md:items-center md:gap-8 md:px-8">
            <span className={`tag self-start border border-ink px-4 text-ink md:self-center`}>
              ATENÇÃO
            </span>
            <p className="display text-display-sm">
              <DecodeText>{aviso.title}</DecodeText>
            </p>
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

      <Mural />

      <PortalHomeNews />

      {/* Eventos */}
      <section className="mx-auto max-w-7xl px-4 py-(--section-y) md:px-8">
        <SectionHeader title="Próximos eventos" to="/eventos" />
        {main ? (
          <div className="grid gap-5 md:grid-cols-12">
            <FeaturedEvent event={main} className="md:col-span-8" />
            <ul className="md:col-span-4 [&>li:first-child]:border-t-0">
              {rest.slice(0, 4).map((e) => (
                <EventListItem key={e.slug} event={e} />
              ))}
              {rest.length === 0 && (
                <li className="reveal border-t border-divider py-4 text-sm text-muted-foreground">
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
        <div className="mx-auto max-w-7xl px-4 py-(--section-y) md:px-8">
          <SectionHeader title="Feito por aqui" to="/projetos" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {destaques.map((p, i) => (
              <ProjectCard key={p.slug} project={p} alt={i % 2 === 1} />
            ))}
          </div>
        </div>
      </section>

      {/* Materiais */}
      <section className="bg-background">
        <div className="mx-auto max-w-7xl px-4 py-(--section-y) md:px-8">
          <SectionHeader title="Últimos materiais" to="/vida-academica" />
          {/* The section header already draws the rule above the first row. */}
          <ul className="[&>li:first-child]:border-t-0 [&>li:first-child>*>*]:pt-0">
            {materiais.map((m) => {
              const row = (
                <ListRowContent icon={materialIcon(m.type)} label={m.type} title={m.title} />
              );
              return (
                <li key={m.key} className="reveal border-t border-divider">
                  {m.to ? (
                    <Link to={m.to} params={{ slug: m.slug }} className="group block">
                      {row}
                    </Link>
                  ) : (
                    <ExternalLink href={m.href} className="block">
                      {row}
                    </ExternalLink>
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
