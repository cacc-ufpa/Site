import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays } from "lucide-react";
import { DecodeText } from "@/components/site/DecodeText";
import { Notice, PageHead } from "@/components/site/Shell";
import {
  EventCard,
  ExternalLink,
  FeaturedEvent,
  ListRowContent,
} from "@/components/site/Cards";
import { eventosPassados, proximosEventos } from "@/lib/content";
import { dataPtBr } from "@/lib/portal-content";

export const Route = createFileRoute("/eventos/")({
  head: () => ({
    meta: [
      { title: "Eventos — CACC" },
      {
        name: "description",
        content:
          "Agenda de eventos, palestras e oficinas do CACC, e o arquivo de eventos passados.",
      },
      { property: "og:title", content: "Eventos — CACC" },
      {
        property: "og:description",
        content: "Agenda visual de eventos da Computação.",
      },
    ],
  }),
  component: Eventos,
});

function Eventos() {
  const [main, ...rest] = proximosEventos();
  const passados = eventosPassados();
  return (
    <>
      <PageHead title="Agenda" />
      <section className="mx-auto max-w-7xl px-4 py-(--section-y) md:px-8">
        {main ? (
          <>
            <FeaturedEvent event={main} />
            {rest.length > 0 && (
              <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {rest.map((e) => (
                  <EventCard key={e.slug} event={e} />
                ))}
              </div>
            )}
          </>
        ) : (
          <Notice>Nenhum evento agendado no momento.</Notice>
        )}
      </section>
      {passados.length > 0 && (
        <section className="mx-auto grid max-w-7xl gap-10 px-4 py-(--section-y) md:grid-cols-[1fr_2fr] md:px-8">
          <h2 className="display text-display-md">
            <DecodeText>Arquivo</DecodeText>
          </h2>
          <ul>
            {passados.map((e) => (
              <li key={e.slug} className="reveal border-t border-divider">
                <ExternalLink href={e.url} className="block">
                  <ListRowContent
                    icon={CalendarDays}
                    label={dataPtBr(e.date)}
                    title={e.title}
                    linked={!!e.url}
                  />
                </ExternalLink>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
