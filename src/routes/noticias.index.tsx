import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Notice, FilterChip, PageHead } from "@/components/site/Shell";
import { NewsCard } from "@/components/site/Cards";
import { noticias } from "@/lib/portal-content";

export const Route = createFileRoute("/noticias/")({
  head: () => ({
    meta: [
      { title: "Notícias — CACC/UFPA" },
      {
        name: "description",
        content:
          "Notícias, comunicados e novidades da comunidade de Ciência da Computação da UFPA.",
      },
    ],
  }),
  component: NoticiasPage,
});

function NoticiasPage() {
  const [categoria, setCategoria] = useState("Todas");
  const categorias = ["Todas", ...new Set(noticias.map((n) => n.category))];
  const exibidas = noticias.filter(
    (n) => categoria === "Todas" || categoria === n.category,
  );

  return (
    <>
      <PageHead title="Notícias" />
      <section className="mx-auto max-w-7xl px-4 py-(--section-y) md:px-8">
        <div
          className="mb-7 flex flex-wrap gap-2"
          role="group"
          aria-label="Filtrar notícias por categoria"
        >
          {categorias.map((c) => (
            <FilterChip
              key={c}
              active={categoria === c}
              onClick={() => setCategoria(c)}
            >
              {c}
            </FilterChip>
          ))}
        </div>
        {exibidas.length ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {exibidas.map((n) => (
              <NewsCard key={n.slug} noticia={n} />
            ))}
          </div>
        ) : (
          <Notice>
            {noticias.length
              ? "Não há notícias nessa categoria."
              : "Ainda não há notícias publicadas. As primeiras matérias aparecerão aqui e também na página inicial."}
          </Notice>
        )}
      </section>
    </>
  );
}
