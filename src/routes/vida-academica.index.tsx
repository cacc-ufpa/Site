import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Notice, FilterChip, SectionHeader } from "@/components/site/Shell";
import {
  AcademicPageCard,
  ManualListItem,
  MaterialCard,
} from "@/components/site/Cards";
import { ACERVO_CATEGORIAS, acervo, manuais } from "@/lib/content";
import { paginasAcademicas } from "@/lib/portal-content";

export const Route = createFileRoute("/vida-academica/")({
  head: () => ({
    meta: [
      { title: "Vida Acadêmica — CACC/UFPA" },
      {
        name: "description",
        content:
          "Informações acadêmicas, manuais e materiais de estudo para estudantes de Ciência da Computação.",
      },
    ],
  }),
  component: VidaAcademicaPage,
});

function VidaAcademicaPage() {
  return (
    <>
      {/* No visible page title: the first section heading opens the page, so it takes the PageHead's top spacing. */}
      <h1 className="sr-only">Vida Acadêmica</h1>
      <section className="mx-auto max-w-7xl px-4 pt-12 pb-(--section-y) md:px-8 md:pt-20">
        <SectionHeader title="Informações acadêmicas" />
        {paginasAcademicas.length ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {paginasAcademicas.map((item) => (
              <AcademicPageCard key={item.slug} pagina={item} />
            ))}
          </div>
        ) : (
          <Notice>
            Páginas sobre PPCs, estágio, TCC, calendário e outros procedimentos
            serão adicionadas após conferência das informações oficiais.
          </Notice>
        )}
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-(--section-y) md:px-8">
        <SectionHeader title="Manuais" />
        {manuais.length ? (
          <ul className="[&>li:first-child]:border-t-0 [&>li:first-child>a]:pt-0">
            {manuais.map((item) => (
              <ManualListItem key={item.slug} manual={item} />
            ))}
          </ul>
        ) : (
          <Notice>
            Os manuais serão exibidos aqui quando forem cadastrados.
          </Notice>
        )}
      </section>

      <AcervoSection />
    </>
  );
}

function AcervoSection() {
  const [categoria, setCategoria] = useState<string | null>(null);
  const categorias = ACERVO_CATEGORIAS.filter((c) =>
    acervo.some((r) => r.category === c),
  );
  const exibidos = acervo.filter((r) => !categoria || r.category === categoria);
  return (
    <section className="mx-auto max-w-7xl px-4 pb-(--section-y) md:px-8">
      <SectionHeader title="Acervo" />
      {acervo.length ? (
        <>
          <div
            className="mb-7 flex flex-wrap gap-2"
            role="group"
            aria-label="Filtrar acervo por área"
          >
            {[null, ...categorias].map((c) => (
              <FilterChip
                key={c ?? "all"}
                active={categoria === c}
                onClick={() => setCategoria(c)}
              >
                {c ?? "Tudo"}
              </FilterChip>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {exibidos.map((r) => (
              <MaterialCard key={r.slug} recurso={r} />
            ))}
          </div>
        </>
      ) : (
        <Notice>
          Os materiais de estudo serão exibidos aqui quando forem cadastrados.
        </Notice>
      )}
    </section>
  );
}
