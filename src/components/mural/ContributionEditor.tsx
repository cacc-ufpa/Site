import { useState } from "react";
import { DrawingPad } from "@/components/mural/DrawingPad";
import { FilterChip } from "@/components/mural/FilterChip";
import { WhiteboardConverter } from "@/components/mural/WhiteboardConverter";

const WAYS = [
  { value: "draw", label: "Desenhar aqui" },
  { value: "upload", label: "Enviar imagem" },
] as const;

type Way = (typeof WAYS)[number]["value"];

/** As duas formas de criar uma contribuição: desenhar na página ou converter uma imagem em traços de quadro branco. */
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
      {/* Os dois continuam montados para que voltar a um deles mantenha o desenho ou a imagem enviada. */}
      <div hidden={way !== "draw"}>
        <DrawingPad header={waySwitch} />
      </div>
      <div hidden={way !== "upload"}>
        <WhiteboardConverter header={waySwitch} />
      </div>
    </>
  );
}
