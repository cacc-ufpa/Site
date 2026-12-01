import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, IdCard } from "lucide-react";
import { DecodeText } from "@/components/site/DecodeText";
import { CardMeta, Cover, PageHead } from "@/components/site/Shell";
import { gestao, type Integrante } from "@/lib/content";
import { followPointer } from "@/components/site/spotlight";

export const Route = createFileRoute("/gestao")({
  head: () => ({
    meta: [
      { title: "Gestão — CACC" },
      {
        name: "description",
        content:
          "Conheça a gestão atual do Centro Acadêmico de Ciência da Computação.",
      },
      { property: "og:title", content: "Gestão — CACC" },
      {
        property: "og:description",
        content: "Integrantes e coordenações do CACC.",
      },
    ],
  }),
  component: Gestao,
});

function Gestao() {
  const destaque = gestao.members.filter((m) => m.highlight);
  const demais = gestao.members.filter((m) => !m.highlight);
  return (
    <>
      <PageHead title="Gestão">{gestao.intro}</PageHead>
      {gestao.demo && (
        <div className="mx-auto mt-(--section-y) max-w-7xl px-4 md:px-8">
          <p className="bg-neon px-4 py-3 text-center text-sm text-ink">
            A gestão do CACC está passando por mudanças. Em breve as informações
            sobre a nova gestão serão atualizadas.
          </p>
        </div>
      )}
      <section className="mx-auto max-w-7xl px-4 py-(--section-y) md:px-8">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {destaque.map((m) => (
            <MemberCard key={m.name} member={m} />
          ))}
        </div>
        <div className="mt-(--section-y) grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {demais.map((m) => (
            <MemberCard key={m.name} member={m} />
          ))}
        </div>
      </section>
    </>
  );
}

function MemberCard({ member }: { member: Integrante }) {
  return (
    <div
      onPointerMove={followPointer}
      className="reveal card-spotlight flex min-w-0 flex-col overflow-hidden"
    >
      <Cover
        src={member.photo}
        alt={member.name}
        className="!block !h-[300px] !w-full object-cover"
      />
      <div className="card-surface flex grow flex-col p-5">
        <CardMeta label={member.role} icon={IdCard} highlight="always" />
        <h2 className="mt-3 break-words text-xl font-bold leading-tight">
          <DecodeText>{member.name}</DecodeText>
        </h2>
        <p className="mt-2 text-sm text-paper/70">{member.bio}</p>
        <Links links={member.links} />
      </div>
    </div>
  );
}

function Links({ links }: { links: { label: string; url: string }[] }) {
  const labeled = links.filter((l) => l.label);
  if (!labeled.length) return null;
  return (
    <div className="mt-auto flex flex-wrap gap-4 pt-4">
      {labeled.map((l) => (
        <a
          key={l.url}
          href={l.url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-xs uppercase text-violet hover:text-neon"
        >
          {l.label}
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </a>
      ))}
    </div>
  );
}
