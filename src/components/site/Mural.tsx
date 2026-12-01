import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, Minus, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { FilterChip, SectionHeader } from "@/components/site/Shell";
import { WHITEBOARD_CLASS } from "@/components/site/board";
import { Button } from "@/components/ui/button";
import { MuralSubmitDialog } from "@/components/site/MuralSubmitDialog";
import {
  BOARD,
  contributions,
  getDraft,
  setDraft,
  turmas,
  type Draft,
} from "@/lib/mural";
import {
  VIEWPORT_ASPECT,
  canPlace,
  clampView,
  contributionSize,
  freeSpots,
  moveWithin,
  resizeFromCorner,
  zoomAt,
  zoomedOutView,
  type Corner,
  type Point,
  type Rect,
  type Size,
  type View,
} from "@/lib/mural-geometry";

/** Hover only darkens, with no movement: the buttons sit right next to the selection being edited. */
const PLACEMENT_BUTTON_CLASS =
  "size-8 rounded-none shadow-none hover:brightness-90";

/** Pointer travel, in pixels, under which a press counts as a click instead of a pan. */
const CLICK_SLOP = 6;

const CORNERS: { corner: Corner; cursor: string }[] = [
  { corner: "nw", cursor: "cursor-nwse-resize" },
  { corner: "ne", cursor: "cursor-nesw-resize" },
  { corner: "sw", cursor: "cursor-nesw-resize" },
  { corner: "se", cursor: "cursor-nwse-resize" },
];

const toBoard = (view: View, p: Point): Point => ({
  x: (p.x - view.x) / view.scale,
  y: (p.y - view.y) / view.scale,
});

const contains = (r: Rect, p: Point) =>
  p.x >= r.x && p.x <= r.x + r.width && p.y >= r.y && p.y <= r.y + r.height;

/** What dragging the draft's selection box is doing: moving it, or resizing it from a corner. */
type Gesture =
  | { kind: "move"; start: Point; origin: Rect }
  | { kind: "resize"; corner: Corner; origin: Rect };

/**
 * Home section with the whole board and zoom. When a contribution is waiting (see `setDraft`), it arrives selected
 * on a free spot, and its author moves and resizes it like a layer in an image editor before confirming.
 */
export function Mural() {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View | null>(null);
  const viewRef = useRef(view);
  viewRef.current = view;
  const [turma, setTurma] = useState<string | null>(null);
  const [inspected, setInspected] = useState<
    (typeof contributions)[number] | null
  >(null);
  const [draft, setDraftState] = useState<Draft | null>(getDraft);
  const [placed, setPlaced] = useState<Rect | null>(() => {
    if (!draft) return null;
    const size = contributionSize(draft.width, draft.height);
    // A random free spot rather than the most central one: people who confirm without moving their contribution
    // would otherwise all ask for the same area.
    const spots = freeSpots(size, contributions, BOARD);
    return (
      spots[Math.floor(Math.random() * spots.length)] ?? { x: 0, y: 0, ...size }
    );
  });
  const initialFocus = useRef(
    placed && {
      x: placed.x + placed.width / 2,
      y: placed.y + placed.height / 2,
    },
  );
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const pointers = useRef(new Map<number, Point>());
  const travel = useRef(0);
  const gesture = useRef<Gesture | null>(null);

  const viewportSize = (): Size => {
    const box = viewportRef.current!.getBoundingClientRect();
    return { width: box.width, height: box.height };
  };

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    setView(
      zoomedOutView(viewportSize(), BOARD, initialFocus.current ?? undefined),
    );
    // The zoom limits depend on the viewport size, so a resize re-applies them.
    const resize = new ResizeObserver(() =>
      setView((v) => v && clampView(v, viewportSize(), BOARD)),
    );
    resize.observe(viewport);
    return () => resize.disconnect();
  }, []);

  const local = (event: PointerEvent): Point => {
    const box = viewportRef.current!.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };

  const contributionAt = (p: Point) => {
    const v = viewRef.current;
    if (!v) return null;
    const board = toBoard(v, p);
    return contributions.find((c) => contains(c, board)) ?? null;
  };

  function onPointerDown(event: PointerEvent) {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, local(event));
    if (pointers.current.size === 1) travel.current = 0;
  }

  function onPointerMove(event: PointerEvent) {
    const p = local(event);
    const previous = pointers.current.get(event.pointerId);
    if (!previous) {
      if (event.pointerType === "mouse") setInspected(contributionAt(p));
      return;
    }
    pointers.current.set(event.pointerId, p);
    travel.current += Math.hypot(p.x - previous.x, p.y - previous.y);
    const [other] = [...pointers.current].filter(
      ([id]) => id !== event.pointerId,
    );
    if (other) {
      // Pinch: scale by the change in finger distance, around the midpoint, and follow the midpoint as it moves.
      const [, o] = other;
      const factor =
        Math.hypot(p.x - o.x, p.y - o.y) /
        Math.max(1, Math.hypot(previous.x - o.x, previous.y - o.y));
      const mid = { x: (p.x + o.x) / 2, y: (p.y + o.y) / 2 };
      const midShift = { x: (p.x - previous.x) / 2, y: (p.y - previous.y) / 2 };
      setView((v) => {
        if (!v) return v;
        const size = viewportSize();
        const zoomed = zoomAt(v, factor, mid, size, BOARD);
        return clampView(
          { ...zoomed, x: zoomed.x + midShift.x, y: zoomed.y + midShift.y },
          size,
          BOARD,
        );
      });
      return;
    }
    setView(
      (v) =>
        v &&
        clampView(
          { ...v, x: v.x + p.x - previous.x, y: v.y + p.y - previous.y },
          viewportSize(),
          BOARD,
        ),
    );
  }

  function onPointerUp(event: PointerEvent) {
    const wasLast = pointers.current.size === 1;
    pointers.current.delete(event.pointerId);
    if (wasLast && travel.current <= CLICK_SLOP)
      setInspected(contributionAt(local(event)));
  }

  function startGesture(event: PointerEvent, next: Gesture) {
    // The selection box sits inside the board viewport: keep its drags from also panning the board.
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = next;
  }

  function onGestureMove(event: PointerEvent) {
    event.stopPropagation();
    const current = gesture.current;
    const v = viewRef.current;
    if (!current || !v) return;
    const point = toBoard(v, local(event));
    setPlaced(
      current.kind === "move"
        ? moveWithin(
            current.origin,
            point.x - current.start.x,
            point.y - current.start.y,
            BOARD,
          )
        : resizeFromCorner(current.origin, current.corner, point, BOARD),
    );
  }

  function endGesture(event: PointerEvent) {
    event.stopPropagation();
    gesture.current = null;
  }

  function cancelPlacement() {
    setDraft(null);
    setDraftState(null);
    setPlaced(null);
  }

  function zoomBy(factor: number) {
    const size = viewportSize();
    setView(
      (v) =>
        v &&
        zoomAt(
          v,
          factor,
          { x: size.width / 2, y: size.height / 2 },
          size,
          BOARD,
        ),
    );
  }

  const placedValid = !!placed && canPlace(placed, contributions, BOARD);
  const editing = !!draft && !!placed && !sent;
  // The selection box, handles and button live in screen space, so they keep their size at any zoom.
  const screen =
    view && placed
      ? {
          left: view.x + placed.x * view.scale,
          top: view.y + placed.y * view.scale,
          width: placed.width * view.scale,
          height: placed.height * view.scale,
        }
      : null;
  const buttonBelow =
    !!screen &&
    !!viewportRef.current &&
    screen.top + screen.height + 44 <= viewportSize().height;

  return (
    <section
      id="mural"
      className="mx-auto max-w-7xl scroll-mt-(--header-offset) px-4 py-(--section-y) md:px-8"
    >
      <SectionHeader
        title="Mural"
        action={
          <Button asChild size="cta">
            <Link to="/mural/enviar">
              Deixar minha marca <ArrowRight />
            </Link>
          </Button>
        }
      />
      {!draft && turmas.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          <FilterChip active={turma === null} onClick={() => setTurma(null)}>
            Todas as turmas
          </FilterChip>
          {turmas.map((t) => (
            <FilterChip
              key={t}
              active={turma === t}
              onClick={() => setTurma(t)}
            >
              Turma {t}
            </FilterChip>
          ))}
        </div>
      )}

      <div
        ref={viewportRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={(event) => pointers.current.delete(event.pointerId)}
        // Touch fires a leave after every tap, which would erase the name the tap just showed.
        onPointerLeave={(event) =>
          event.pointerType === "mouse" && setInspected(null)
        }
        style={{ aspectRatio: VIEWPORT_ASPECT }}
        className={`relative w-full cursor-grab touch-pan-y select-none overflow-hidden active:cursor-grabbing ${WHITEBOARD_CLASS}`}
      >
        {view && (
          <div
            className="absolute top-0 left-0 origin-top-left"
            style={{
              width: BOARD.width,
              height: BOARD.height,
              transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
            }}
          >
            {contributions.map((c) => (
              <img
                key={c.slug}
                src={c.image}
                alt={`Contribuição de ${c.name}, turma ${c.turma}`}
                draggable={false}
                className="absolute object-contain transition-opacity duration-300"
                style={{
                  left: c.x,
                  top: c.y,
                  width: c.width,
                  height: c.height,
                  opacity: turma && c.turma !== turma ? 0.12 : 1,
                }}
              />
            ))}
            {draft && placed && (
              <img
                src={draft.url}
                alt="Sua contribuição"
                draggable={false}
                className={`pointer-events-none absolute object-contain ${sent ? "outline-2 outline-offset-8 outline-neon outline-dashed" : ""}`}
                style={{
                  left: placed.x,
                  top: placed.y,
                  width: placed.width,
                  height: placed.height,
                }}
              />
            )}
          </div>
        )}

        {editing && screen && (
          <>
            <div
              onPointerDown={(event) =>
                startGesture(event, {
                  kind: "move",
                  start: toBoard(view!, local(event)),
                  origin: placed,
                })
              }
              onPointerMove={onGestureMove}
              onPointerUp={endGesture}
              onPointerCancel={endGesture}
              className={`absolute cursor-move touch-none border ${placedValid ? "border-neon" : "border-coral"}`}
              style={screen}
            >
              {CORNERS.map(({ corner, cursor }) => (
                <span
                  key={corner}
                  aria-hidden="true"
                  onPointerDown={(event) =>
                    startGesture(event, {
                      kind: "resize",
                      corner,
                      origin: placed,
                    })
                  }
                  onPointerMove={onGestureMove}
                  onPointerUp={endGesture}
                  onPointerCancel={endGesture}
                  className={`absolute size-3 touch-none border bg-white ${cursor} ${placedValid ? "border-neon" : "border-coral"} ${corner.includes("n") ? "-top-1.5" : "-bottom-1.5"} ${corner.includes("w") ? "-left-1.5" : "-right-1.5"}`}
                />
              ))}
            </div>
            <div
              onPointerDown={(event) => event.stopPropagation()}
              onPointerMove={(event) => event.stopPropagation()}
              className="absolute flex -translate-x-1/2 gap-1"
              style={{
                left: Math.min(
                  Math.max(screen.left + screen.width / 2, 40),
                  viewportSize().width - 40,
                ),
                top: buttonBelow
                  ? screen.top + screen.height + 12
                  : Math.max(8, screen.top - 44),
              }}
            >
              <Button
                size="icon"
                disabled={!placedValid}
                onClick={() => setSubmitting(true)}
                aria-label="Confirmar"
                title={
                  placedValid
                    ? "Confirmar"
                    : "Não cabe aqui: está em cima de outra contribuição"
                }
                className={`${PLACEMENT_BUTTON_CLASS} hover:bg-primary`}
              >
                <Check />
              </Button>
              <Button
                size="icon"
                variant="secondary"
                onClick={cancelPlacement}
                aria-label="Cancelar"
                title="Cancelar"
                className={`${PLACEMENT_BUTTON_CLASS} hover:bg-secondary`}
              >
                <X />
              </Button>
            </div>
          </>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p aria-live="polite" className="text-xs text-paper/70">
          {inspected
            ? `${inspected.name}, ${inspected.turma}`
            : contributions.length === 0
              ? "Nenhuma contribuição ainda"
              : `${contributions.length} ${contributions.length === 1 ? "contribuição" : "contribuições"}`}
        </p>
        <div className="flex gap-1">
          {[
            {
              label: "Diminuir zoom",
              icon: Minus,
              onClick: () => zoomBy(1 / 1.4),
            },
            { label: "Aumentar zoom", icon: Plus, onClick: () => zoomBy(1.4) },
          ].map(({ label, icon: Icon, onClick }) => (
            <button
              key={label}
              type="button"
              title={label}
              aria-label={label}
              onClick={onClick}
              className="border border-paper/30 p-2 hover:border-neon"
            >
              <Icon className="size-4" />
            </button>
          ))}
        </div>
      </div>

      {draft && placed && (
        <MuralSubmitDialog
          open={submitting}
          onOpenChange={setSubmitting}
          png={draft.png}
          rect={placed}
          onSent={(result) => {
            setSubmitting(false);
            setSent(true);
            toast.success("Recebemos sua contribuição!", {
              description: `Ela entra no mural depois que o CACC aprovar; a borda tracejada mostra onde vai ficar.${result === "simulated" ? " (Ambiente de desenvolvimento: o envio foi só simulado.)" : ""}`,
            });
          }}
        />
      )}
    </section>
  );
}
