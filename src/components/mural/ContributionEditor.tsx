import { useState } from "react";
import { DrawingPad } from "@/components/mural/DrawingPad";
import { FilterChip } from "@/components/mural/FilterChip";
import { WhiteboardConverter } from "@/components/mural/WhiteboardConverter";

const WAYS = [
  { value: "draw", label: "Desenhar aqui" },
  { value: "upload", label: "Enviar imagem" },
] as const;

type Way = (typeof WAYS)[number]["value"];

/** The two ways to make a contribution: drawing on the page, or converting an image into whiteboard strokes. */
export function ContributionEditor() {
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
      {/* Both stay mounted so switching back keeps the drawing or the uploaded image. */}
      <div hidden={way !== "draw"}>
        <DrawingPad header={waySwitch} />
      </div>
      <div hidden={way !== "upload"}>
        <WhiteboardConverter header={waySwitch} />
      </div>
    </>
  );
}
