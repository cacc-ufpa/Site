import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  FilterCheckbox,
  FilterChip,
  Notice,
  PageHead,
} from "@/components/site/Shell";
import { OpportunityCard } from "@/components/site/Cards";
import { oportunidades, oportunidadeAberta } from "@/lib/portal-content";

export const Route = createFileRoute("/oportunidades/")({
  head: () => ({
    meta: [
      { title: "Oportunidades — CACC/UFPA" },
      {
        name: "description",
        content:
          "Vagas, estágios, bolsas, iniciação científica, hackathons e editais de interesse dos alunos.",
      },
    ],
  }),
  component: OportunidadesPage,
});

function OportunidadesPage() {
  const [categoria, setCategoria] = useState("Todas");
  const [somenteAbertas, setSomenteAbertas] = useState(false);
  const categorias = [
    "Todas",
    ...new Set(oportunidades.map((item) => item.category)),
  ];
  const exibidas = oportunidades.filter(
    (item) =>
      (categoria === "Todas" || item.category === categoria) &&
      (!somenteAbertas || oportunidadeAberta(item)),
  );

  return (
    <>
      <PageHead title="Oportunidades" />
      <section className="mx-auto max-w-7xl px-4 py-(--section-y) md:px-8">
        <div className="mb-8 flex flex-wrap items-center gap-3">
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Filtrar oportunidades por categoria"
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
          <FilterCheckbox
            checked={somenteAbertas}
            onCheckedChange={setSomenteAbertas}
            className="ml-auto"
          >
            Apenas inscrições abertas
          </FilterCheckbox>
        </div>
        {exibidas.length ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {exibidas.map((o) => (
              <OpportunityCard key={o.slug} item={o} />
            ))}
          </div>
        ) : (
          <Notice>
            {oportunidades.length
              ? "Nenhuma oportunidade corresponde aos filtros selecionados."
              : "O mural ainda não possui oportunidades cadastradas. Novos editais e vagas aparecerão aqui."}
          </Notice>
        )}
      </section>
    </>
  );
}
