import { Notice, SectionHeader } from "@/components/site/Shell";
import { NewsCard, OpportunityCard } from "@/components/site/Cards";
import {
  noticias,
  oportunidades,
  oportunidadeAberta,
} from "@/lib/portal-content";

/** Seções adicionais, independentes da lógica dos eventos e projetos da home. */
export function PortalHomeNews() {
  const destaques = noticias.slice(0, 3);
  return (
    <section className="bg-background">
      <div className="mx-auto max-w-7xl px-4 py-(--section-y) md:px-8">
        <SectionHeader title="Últimas notícias" to="/noticias" />
        {destaques.length ? (
          <div className="grid gap-4 md:grid-cols-3">
            {destaques.map((noticia) => (
              <NewsCard key={noticia.slug} noticia={noticia} />
            ))}
          </div>
        ) : (
          <Notice>
            As notícias serão publicadas aqui assim que a primeira matéria for
            cadastrada.
          </Notice>
        )}
      </div>
    </section>
  );
}

export function PortalHomeOpportunities() {
  const abertas = oportunidades.filter((item) => oportunidadeAberta(item));
  const destaques = abertas.length
    ? abertas.slice(0, 3)
    : oportunidades.slice(0, 3);
  return (
    <section className="bg-ink">
      <div className="mx-auto max-w-7xl px-4 py-(--section-y) md:px-8">
        <SectionHeader title="Oportunidades" to="/oportunidades" />
        {destaques.length ? (
          <div className="grid gap-4 md:grid-cols-3">
            {destaques.map((item) => (
              <OpportunityCard key={item.slug} item={item} />
            ))}
          </div>
        ) : (
          <Notice>
            Nenhuma oportunidade com inscrições confirmadas no momento. Confira
            o mural completo.
          </Notice>
        )}
      </div>
    </section>
  );
}
