import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { PageHead } from "@/components/site/Shell";
import { FeaturedProjectCard, ProjectCard } from "@/components/site/Cards";
import { Button } from "@/components/ui/button";
import { projetos, site } from "@/lib/content";

export const Route = createFileRoute("/projetos/")({
  head: () => ({
    meta: [
      { title: "Projetos — CACC" },
      {
        name: "description",
        content:
          "Vitrine de projetos desenvolvidos por estudantes de Ciência da Computação.",
      },
      { property: "og:title", content: "Projetos — CACC" },
      {
        property: "og:description",
        content: "O que a comunidade de Computação está construindo.",
      },
    ],
  }),
  component: Projetos,
});

function Projetos() {
  const doMes = projetos.find((p) => p.month_project);
  const outros = projetos.filter((p) => p !== doMes);
  return (
    <>
      <PageHead
        title="Projetos"
        action={
          site.vote_url && (
            <Button asChild variant="outline" size="cta">
              <a href={site.vote_url} target="_blank" rel="noreferrer">
                Votar no próximo <ArrowUpRight />
              </a>
            </Button>
          )
        }
      />
      {doMes && (
        <section className="mx-auto max-w-7xl px-4 pt-(--section-y) md:px-8">
          <FeaturedProjectCard project={doMes} />
        </section>
      )}
      <section className="mx-auto max-w-7xl px-4 py-(--section-y) md:px-8">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {outros.map((p, i) => (
            <ProjectCard key={p.slug} project={p} alt={i % 2 === 1} />
          ))}
        </div>
      </section>
    </>
  );
}
