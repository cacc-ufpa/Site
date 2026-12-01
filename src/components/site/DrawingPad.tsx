import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import { Trash2, Undo2 } from "lucide-react";
import { WHITEBOARD_CLASS } from "@/components/site/board";
import {
  ContributionActions,
  MarkerSwatches,
} from "@/components/site/contribution-controls";
import { FilterChip } from "@/components/site/Shell";
import type { Point } from "@/lib/mural-geometry";
import { pullBrush } from "@/lib/stroke-smoothing";
import { MARKERS, markerColor } from "@/lib/whiteboard";

interface Stroke {
  points: Point[];
  color: string;
  width: number;
  erase: boolean;
  /** Mouse strokes go through the stabilizer; pen and touch are already steady, and lag under a finger feels broken. */
  stabilized: boolean;
}

/** Drawing resolution; the canvas scales to the screen, and pointer positions are mapped back to these pixels. */
const CANVAS = { width: 800, height: 500 };

/** Stabilizer string length, in canvas pixels: long enough to swallow mouse tremor, short enough to keep small loops. */
const STABILIZER_RADIUS = 6;

const THICKNESSES = [
  { label: "Fina", width: 4 },
  { label: "Média", width: 9 },
  { label: "Grossa", width: 18 },
];

const TOOL_BUTTON_CLASS =
  "inline-flex items-center gap-2 border border-paper/30 px-3 py-2 text-xs uppercase hover:border-neon disabled:pointer-events-none disabled:opacity-40";

/** Strokes run through the midpoints between samples, so a fast hand draws curves instead of straight segments. */
function drawStroke(
  context: CanvasRenderingContext2D,
  { points, color, width, erase }: Stroke,
) {
  const [first] = points;
  if (!first) return;
  context.globalCompositeOperation = erase ? "destination-out" : "source-over";
  context.strokeStyle = color;
  context.fillStyle = color;
  context.lineWidth = width;
  context.lineCap = "round";
  context.lineJoin = "round";
  if (points.length === 1) {
    context.beginPath();
    context.arc(first.x, first.y, width / 2, 0, Math.PI * 2);
    context.fill();
    return;
  }
  context.beginPath();
  context.moveTo(first.x, first.y);
  for (let i = 1; i < points.length - 1; i++) {
    const point = points[i]!;
    const next = points[i + 1]!;
    context.quadraticCurveTo(
      point.x,
      point.y,
      (point.x + next.x) / 2,
      (point.y + next.y) / 2,
    );
  }
  const last = points[points.length - 1]!;
  context.lineTo(last.x, last.y);
  context.stroke();
}

/**
 * Free drawing with the whiteboard markers; the result leaves through the same actions as a converted image.
 * `header` sits atop the controls column, level with the top of the board.
 */
export function DrawingPad({ header }: { header?: ReactNode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const current = useRef<Stroke | null>(null);
  const [marker, setMarker] = useState(0);
  const [thickness, setThickness] = useState(THICKNESSES[1]!.width);
  const [erasing, setErasing] = useState(false);

  function paint() {
    const context = canvasRef.current?.getContext("2d");
    if (!context) return;
    context.clearRect(0, 0, CANVAS.width, CANVAS.height);
    for (const stroke of strokes) drawStroke(context, stroke);
    if (current.current) drawStroke(context, current.current);
  }

  useEffect(paint, [strokes]);

  function toCanvas(event: { clientX: number; clientY: number }): Point {
    const box = canvasRef.current!.getBoundingClientRect();
    return {
      x: ((event.clientX - box.left) * CANVAS.width) / box.width,
      y: ((event.clientY - box.top) * CANVAS.height) / box.height,
    };
  }

  function onPointerDown(event: PointerEvent<HTMLCanvasElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    current.current = {
      points: [toCanvas(event)],
      color: markerColor(MARKERS[marker]!),
      // The eraser is wider than the marker so cleaning up doesn't take many passes.
      width: erasing ? thickness * 2.5 : thickness,
      erase: erasing,
      stabilized: event.pointerType === "mouse",
    };
    paint();
  }

  function onPointerMove(event: PointerEvent<HTMLCanvasElement>) {
    const stroke = current.current;
    if (!stroke) return;
    // Coalesced events carry the samples the browser merged between frames, which keeps fast strokes smooth.
    for (const sample of event.nativeEvent.getCoalescedEvents?.() ?? [
      event.nativeEvent,
    ]) {
      const point = toCanvas(sample);
      if (!stroke.stabilized) {
        stroke.points.push(point);
        continue;
      }
      const brush = pullBrush(
        stroke.points[stroke.points.length - 1]!,
        point,
        STABILIZER_RADIUS,
      );
      if (brush) stroke.points.push(brush);
    }
    paint();
  }

  function onPointerUp() {
    const stroke = current.current;
    if (!stroke) return;
    current.current = null;
    setStrokes((previous) => [...previous, stroke]);
  }

  const hasInk = strokes.some((stroke) => !stroke.erase);

  return (
    <div className="grid gap-8 lg:grid-cols-[22rem_1fr]">
      <div className="flex flex-col gap-6">
        {header}
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-xs uppercase text-paper/60">
            Ferramenta
          </legend>
          <div className="flex flex-wrap gap-2">
            <FilterChip active={!erasing} onClick={() => setErasing(false)}>
              Marcador
            </FilterChip>
            <FilterChip active={erasing} onClick={() => setErasing(true)}>
              Borracha
            </FilterChip>
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-xs uppercase text-paper/60">Cor</legend>
          <MarkerSwatches
            selected={erasing ? null : marker}
            onSelect={(index) => {
              setMarker(index);
              setErasing(false);
            }}
          />
        </fieldset>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-xs uppercase text-paper/60">
            Espessura
          </legend>
          <div className="flex flex-wrap gap-2">
            {THICKNESSES.map(({ label, width }) => (
              <FilterChip
                key={label}
                active={thickness === width}
                onClick={() => setThickness(width)}
              >
                {label}
              </FilterChip>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={TOOL_BUTTON_CLASS}
            disabled={strokes.length === 0}
            onClick={() => setStrokes((previous) => previous.slice(0, -1))}
          >
            <Undo2 className="size-4" aria-hidden="true" /> Desfazer
          </button>
          <button
            type="button"
            className={TOOL_BUTTON_CLASS}
            disabled={strokes.length === 0}
            onClick={() => setStrokes([])}
          >
            <Trash2 className="size-4" aria-hidden="true" /> Limpar
          </button>
        </div>

        <ContributionActions
          canvas={() => canvasRef.current}
          disabled={!hasInk}
        />
      </div>

      <div className="relative">
        <canvas
          ref={canvasRef}
          width={CANVAS.width}
          height={CANVAS.height}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          aria-label="Quadro para desenhar"
          className={`block w-full touch-none ${erasing ? "cursor-cell" : "cursor-crosshair"} ${WHITEBOARD_CLASS}`}
        />
        {strokes.length === 0 && (
          <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-ink/40">
            Desenhe ou assine aqui
          </p>
        )}
      </div>
    </div>
  );
}
