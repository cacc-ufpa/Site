import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowUpRight, GraduationCap, School } from "lucide-react";
import { PageHead } from "@/components/site/Shell";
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
      <PageHead n="05" title="Vida Acadêmica" kicker="Guia do estudante">
        Um ponto de partida para estudar, consultar documentos e resolver questões práticas da
        graduação.
      </PageHead>
      <main className="mx-auto max-w-7xl px-4 py-12 md:px-8">
        <section>
          <h2 className="display border-b border-paper/30 pb-4 text-4xl md:text-5xl">
            Informações acadêmicas
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {paginasAcademicas.map((item) => (
              <Link
                key={item.slug}
                to="/vida-academica/$slug"
                params={{ slug: item.slug }}
                className="group border border-paper/30 bg-card p-5 hover:border-violet"
              >
                <span className="font-mono text-xs uppercase text-violet">{item.category}</span>
                <h3 className="font-title mt-2 text-xl font-bold group-hover:text-neon">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-paper/70">{item.description}</p>
              </Link>
            ))}
            {!paginasAcademicas.length && (
              <p className="border-l-2 border-violet bg-card p-5 text-sm text-paper/75">
                Páginas sobre PPCs, estágio, TCC, calendário e outros procedimentos serão
                adicionadas após conferência das informações oficiais.
              </p>
            )}
          </div>
        </section>

        <section className="mt-14">
          <h2 className="display border-b border-paper/30 pb-4 text-4xl md:text-5xl">Manuais</h2>
          <div className="mt-6 grid gap-3 md:grid-cols-2">
            {manuais.map((item) => (
              <Link
                key={item.slug}
                to="/manuais/$slug"
                params={{ slug: item.slug }}
                className="group flex items-start justify-between gap-3 border border-paper/30 p-4 hover:border-neon"
              >
                <span>
                  <span className="block font-title text-lg font-semibold group-hover:text-neon">
                    {item.title}
                  </span>
                  <span className="mt-1 block text-sm text-paper/65">{item.description}</span>
                </span>
                <ArrowUpRight className="size-5 shrink-0 text-neon" />
              </Link>
            ))}
            {!manuais.length && (
              <p className="text-sm text-paper/60">
                Os manuais serão exibidos aqui quando forem cadastrados.
              </p>
            )}
          </div>
        </section>

        <AcervoSection />

        <section className="mt-14 border border-paper/30 bg-deep/40 p-6">
          <h2 className="font-title text-2xl font-bold">Links institucionais</h2>
          <p className="mt-2 text-sm text-paper/75">
            Para confirmar calendário, horários, turmas e exigências acadêmicas, consulte sempre os
            canais oficiais.
          </p>
          <div className="mt-5 flex flex-wrap gap-4 text-sm">
            <a
              className="link-under inline-flex items-center gap-2 text-neon"
              href="https://www.computacao.ufpa.br/"
              target="_blank"
              rel="noopener noreferrer"
            >
              <School className="size-4" /> FACOMP <ArrowUpRight className="size-4" />
            </a>
            <a
              className="link-under inline-flex items-center gap-2 text-neon"
              href="https://www.ufpa.br/"
              target="_blank"
              rel="noopener noreferrer"
            >
              <GraduationCap className="size-4" /> UFPA <ArrowUpRight className="size-4" />
            </a>
          </div>
        </section>
      </main>
    </>
  );
}

const tones = [
  "bg-deep text-neon",
  "bg-violet text-ink",
  "bg-coral text-ink",
  "bg-ink text-neon",
  "bg-deep text-neon",
];

function AcervoSection() {
  const [cat, setCat] = useState<string | null>(null);
  const cats = ACERVO_CATEGORIAS.filter((c) => acervo.some((r) => r.category === c));
  const list = acervo.filter((r) => !cat || r.category === cat);
  return (
    <section className="mt-14">
      <h2 className="display border-b border-paper/30 pb-4 text-4xl md:text-5xl">Acervo</h2>
      <div className="mt-6 flex flex-wrap gap-1" role="group" aria-label="Filtrar acervo por área">
        {[null, ...cats].map((c) => (
          <button
            key={c ?? "all"}
            onClick={() => setCat(c)}
            aria-pressed={cat === c}
            className={`shrink-0 border border-border px-3 py-1 text-sm font-semibold ${cat === c ? "bg-ink text-neon" : "hover:bg-neon/10"}`}
          >
            {c ?? "Tudo"}
          </button>
        ))}
      </div>
      <div className="mt-6 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
        {list.map((r) => {
          const tone = tones[Math.max(0, ACERVO_CATEGORIAS.indexOf(r.category)) % tones.length];
          return (
            <a
              key={r.slug}
              href={r.url}
              target="_blank"
              rel="noreferrer"
              className="group flex flex-col"
            >
              {r.image ? (
                <img
                  src={r.image}
                  alt={r.title}
                  className="aspect-[4/3] w-full bg-[#1a1724] p-3 object-contain transition-colors group-hover:bg-[#292038]"
                  loading="lazy"
                />
              ) : (
                <div
                  className={`flex aspect-[4/3] flex-col justify-between p-4 ${tone}`}
                  aria-hidden
                >
                  <span className="font-mono text-[0.65rem] uppercase">{r.category}</span>
                  <span className="display line-clamp-5 text-3xl">{r.title}</span>
                  <span className="font-mono text-xs uppercase">{r.type}</span>
                </div>
              )}
              <span className="tag mt-3 self-start bg-ink text-neon">{r.type}</span>
              <h3 className="mt-2 flex items-start gap-1 text-lg font-semibold group-hover:text-violet">
                {r.title} <ArrowUpRight className="mt-1 size-4 shrink-0" />
              </h3>
              <p className="text-sm text-muted-foreground">{r.description}</p>
            </a>
          );
        })}
      </div>
    </section>
  );
}
