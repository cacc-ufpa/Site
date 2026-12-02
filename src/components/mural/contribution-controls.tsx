import { navigate } from "astro:transitions/client";
import { ArrowDownToLine, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { setDraft } from "@/lib/mural";
import { MARKERS, markerColor, trimBounds } from "@/lib/whiteboard";

/** O conteúdo do canvas recortado nos pixels visíveis, como PNG; null quando nada foi desenhado. */
async function trimmedPng(
  canvas: HTMLCanvasElement,
): Promise<{ blob: Blob; width: number; height: number } | null> {
  const context = canvas.getContext("2d");
  if (!context) return null;
  const bounds = trimBounds(
    context.getImageData(0, 0, canvas.width, canvas.height),
  );
  if (!bounds) return null;
  const trimmed = document.createElement("canvas");
  trimmed.width = bounds.width;
  trimmed.height = bounds.height;
  trimmed
    .getContext("2d")
    ?.drawImage(
      canvas,
      bounds.x,
      bounds.y,
      bounds.width,
      bounds.height,
      0,
      0,
      bounds.width,
      bounds.height,
    );
  const blob = await new Promise<Blob | null>((resolve) =>
    trimmed.toBlob(resolve, "image/png"),
  );
  return blob && { blob, width: bounds.width, height: bounds.height };
}

/** Envia uma contribuição pronta adiante: para o mural, para escolher o lugar, ou para o disco do estudante. */
export function ContributionActions({
  canvas,
  disabled,
}: {
  canvas: () => HTMLCanvasElement | null;
  disabled: boolean;
}) {
  async function png() {
    const source = canvas();
    return source && trimmedPng(source);
  }

  async function placeOnMural() {
    const result = await png();
    if (!result) return;
    setDraft({
      png: result.blob,
      url: URL.createObjectURL(result.blob),
      width: result.width,
      height: result.height,
    });
    void navigate("/#mural");
  }

  async function download() {
    const result = await png();
    if (!result) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(result.blob);
    link.download = "contribuicao-mural.png";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  return (
    <div className="flex flex-wrap gap-3">
      <Button
        size="cta"
        disabled={disabled}
        onClick={() => void placeOnMural()}
      >
        Colocar no mural <ArrowRight />
      </Button>
      <Button
        size="cta"
        variant="outline"
        disabled={disabled}
        onClick={() => void download()}
      >
        Baixar <ArrowDownToLine />
      </Button>
    </div>
  );
}

export function MarkerSwatches({
  selected,
  onSelect,
  disabled = false,
}: {
  selected: number | null;
  onSelect: (index: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {MARKERS.map((marker, i) => (
        <button
          key={marker.name}
          type="button"
          title={marker.name}
          aria-label={marker.name}
          aria-pressed={selected === i}
          disabled={disabled}
          onClick={() => onSelect(i)}
          style={{ backgroundColor: markerColor(marker) }}
          className={`size-7 border-2 disabled:cursor-default ${selected === i ? "border-accent" : "border-transparent"}`}
        />
      ))}
    </div>
  );
}
