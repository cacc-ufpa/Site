import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { DrawingPad } from "@/components/site/DrawingPad";
import { FilterChip, PageHead } from "@/components/site/Shell";
import { WhiteboardConverter } from "@/components/site/WhiteboardConverter";

export const Route = createFileRoute("/mural/enviar")({
  head: () => ({
    meta: [
      { title: "Deixar minha marca — CACC" },
      // Prototype: kept out of search results until the mural goes live.
      { name: "robots", content: "noindex" },
    ],
  }),
  component: EnviarMural,
});

const WAYS = [
  { value: "draw", label: "Desenhar aqui" },
  { value: "upload", label: "Enviar imagem" },
] as const;

type Way = (typeof WAYS)[number]["value"];

function EnviarMural() {
  const [way, setWay] = useState<Way>("draw");
  const waySwitch = (
    <div className="flex flex-wrap gap-2">
      {WAYS.map(({ value, label }) => (
        <FilterChip
          key={value}
          active={way === value}
          onClick={() => setWay(value)}
        >
          {label}
        </FilterChip>
      ))}
    </div>
  );
  return (
    <>
      <PageHead title="Deixar minha marca" />
      <section className="mx-auto max-w-7xl px-4 py-(--section-y) md:px-8">
        {/* Both stay mounted so switching back keeps the drawing or the uploaded image. */}
        <div hidden={way !== "draw"}>
          <DrawingPad header={waySwitch} />
        </div>
        <div hidden={way !== "upload"}>
          <WhiteboardConverter header={waySwitch} />
        </div>
      </section>
    </>
  );
}
