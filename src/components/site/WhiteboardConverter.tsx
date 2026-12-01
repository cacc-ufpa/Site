import {
  useDeferredValue,
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type ReactNode,
} from "react";
import { ImageUp } from "lucide-react";
import { WHITEBOARD_CLASS } from "@/components/site/board";
import {
  ContributionActions,
  MarkerSwatches,
} from "@/components/site/contribution-controls";
import { FilterChip, Notice } from "@/components/site/Shell";
import { Slider } from "@/components/ui/slider";
import {
  ACCEPTED_UPLOAD_TYPES,
  DEFAULT_LEVEL,
  MAX_SIDE,
  convertToWhiteboard,
  fitWithin,
  prepareImage,
  validateUpload,
  type ConversionMode,
  type Ink,
  type Pixels,
  type PreparedImage,
} from "@/lib/whiteboard";

const MODES: Record<
  ConversionMode,
  { label: string; hint: string; levelLabel: string }
> = {
  drawing: {
    label: "Desenho",
    hint: "Para arte digital ou desenho escaneado: tira o fundo e passa as cores para a paleta de marcadores.",
    levelLabel: "Remoção do fundo",
  },
  outline: {
    label: "Imagem pronta",
    hint: "Para fotos e imagens prontas: transforma a imagem em contornos de marcador.",
    levelLabel: "Quantidade de detalhe",
  },
};

async function readPixels(file: File): Promise<Pixels> {
  const bitmap = await createImageBitmap(file);
  const { width, height } = fitWithin(bitmap.width, bitmap.height, MAX_SIDE);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D unavailable");
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  return {
    data: context.getImageData(0, 0, width, height).data,
    width,
    height,
  };
}

/** Upload with a live whiteboard-style preview of the converted contribution. Everything runs in the browser. */
/** `header` sits atop the controls column, level with the top of the board. */
export function WhiteboardConverter({ header }: { header?: ReactNode }) {
  const [image, setImage] = useState<PreparedImage | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<ConversionMode>("drawing");
  const [level, setLevel] = useState(DEFAULT_LEVEL.drawing);
  const [ink, setInk] = useState<Ink>("palette");
  const deferredLevel = useDeferredValue(level);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(
    () => () => {
      if (originalUrl) URL.revokeObjectURL(originalUrl);
    },
    [originalUrl],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!image || !canvas) return;
    const converted = convertToWhiteboard(image, {
      mode,
      level: deferredLevel,
      ink,
    });
    canvas.width = image.width;
    canvas.height = image.height;
    canvas
      .getContext("2d")
      ?.putImageData(new ImageData(converted, image.width, image.height), 0, 0);
  }, [image, mode, deferredLevel, ink]);

  async function load(file: File | undefined) {
    if (!file) return;
    const problem = validateUpload(file);
    setError(problem);
    if (problem) return;
    try {
      setImage(prepareImage(await readPixels(file)));
      setOriginalUrl(URL.createObjectURL(file));
    } catch {
      setError(
        "Não deu para abrir essa imagem. Tente exportar de novo em PNG ou JPG.",
      );
    }
  }

  function chooseMode(next: ConversionMode) {
    setMode(next);
    setLevel(DEFAULT_LEVEL[next]);
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    void load(event.dataTransfer.files[0]);
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[22rem_1fr]">
      <div className="flex flex-col gap-6">
        {header}
        <label
          onDragOver={(event) => event.preventDefault()}
          onDrop={onDrop}
          className="flex cursor-pointer flex-col items-center gap-2 border border-dashed border-paper/30 p-6 text-center text-sm hover:border-neon"
        >
          <ImageUp className="size-6 text-neon" aria-hidden="true" />
          <span>Arraste a imagem aqui ou clique para escolher</span>
          <span className="text-xs text-paper/60">
            PNG, JPG ou WebP, até 8 MB
          </span>
          <input
            type="file"
            accept={ACCEPTED_UPLOAD_TYPES.join(",")}
            className="sr-only"
            onChange={(event) => void load(event.target.files?.[0])}
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-coral">
            {error}
          </p>
        )}

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-xs uppercase text-paper/60">
            Tipo de imagem
          </legend>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(MODES) as ConversionMode[]).map((m) => (
              <FilterChip
                key={m}
                active={mode === m}
                onClick={() => chooseMode(m)}
              >
                {MODES[m].label}
              </FilterChip>
            ))}
          </div>
          <p className="text-sm text-paper/70">{MODES[mode].hint}</p>
        </fieldset>

        <div className="flex flex-col gap-3">
          <div className="flex justify-between text-xs uppercase text-paper/60">
            <span id="level-label">{MODES[mode].levelLabel}</span>
            <span>{level}</span>
          </div>
          <Slider
            aria-labelledby="level-label"
            min={0}
            max={100}
            step={1}
            value={[level]}
            onValueChange={([value = level]) => setLevel(value)}
          />
        </div>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-xs uppercase text-paper/60">
            Cores
          </legend>
          <div className="flex flex-wrap gap-2">
            <FilterChip
              active={ink === "palette"}
              onClick={() => setInk("palette")}
            >
              Paleta de marcadores
            </FilterChip>
            <FilterChip active={ink !== "palette"} onClick={() => setInk(0)}>
              Uma cor só
            </FilterChip>
          </div>
          <MarkerSwatches
            selected={ink === "palette" ? null : ink}
            onSelect={setInk}
            disabled={ink === "palette"}
          />
        </fieldset>

        {originalUrl && (
          <figure className="flex flex-col gap-2">
            <figcaption className="text-xs uppercase text-paper/60">
              Original
            </figcaption>
            <img
              src={originalUrl}
              alt="Imagem original enviada"
              className="max-h-48 w-fit border border-paper/20 object-contain"
            />
          </figure>
        )}

        <ContributionActions
          canvas={() => canvasRef.current}
          disabled={!image}
        />
      </div>

      <div
        className={`flex min-h-[60vh] items-center justify-center p-6 ${WHITEBOARD_CLASS}`}
      >
        {image ? (
          <canvas
            ref={canvasRef}
            className="max-h-[70vh] max-w-full"
            aria-label="Prévia da imagem convertida no quadro"
          />
        ) : (
          <Notice className="max-w-sm">
            Escolha uma imagem para ver como ela fica no quadro.
          </Notice>
        )}
      </div>
    </div>
  );
}
