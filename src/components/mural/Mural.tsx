import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent,
} from "react";
import { Check, Maximize, Minimize, Minus, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { FilterChip } from "@/components/mural/FilterChip";
import { MuralSubmitDialog } from "@/components/mural/MuralSubmitDialog";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { getDraft, setDraft, type Contribution, type Draft } from "@/lib/mural";
import {
  VIEWPORT_ASPECT,
  boardFor,
  canPlace,
  clampView,
  contributionSize,
  freeSpots,
  moveWithin,
  resizeFromCorner,
  resizeView,
  zoomAt,
  zoomedOutView,
  type Corner,
  type Point,
  type Rect,
  type Size,
  type View,
} from "@/lib/mural-geometry";

/** O hover só escurece, sem movimento: os botões ficam logo ao lado da seleção sendo editada. */
const PLACEMENT_BUTTON_CLASS = "size-8 shadow-none hover:brightness-90";

/** Deslocamento do ponteiro, em pixels, abaixo do qual um toque conta como clique em vez de arrasto do quadro. */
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

/** `lock` existe no Chrome do Android, mas não está nos tipos do DOM do TypeScript. */
type LockableOrientation = ScreenOrientation & {
  lock?: (orientation: "landscape") => Promise<void>;
};

/**
 * A tela cheia no celular é em paisagem, como o quadro. Onde não dá para travar a orientação (Safari do iPhone, ou um
 * navegador que recusa), o conteúdo é girado 90° enquanto o aparelho está em pé.
 */
const PORTRAIT_TOUCH = "(orientation: portrait) and (pointer: coarse)";

function subscribePortraitTouch(onChange: () => void) {
  const query = window.matchMedia(PORTRAIT_TOUCH);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const isPortraitTouch = () => window.matchMedia(PORTRAIT_TOUCH).matches;

/** O que arrastar a caixa de seleção do rascunho está fazendo: movendo-o ou redimensionando-o por um canto. */
type Gesture =
  | { kind: "move"; start: Point; origin: Rect }
  | { kind: "resize"; corner: Corner; origin: Rect };

/**
 * O quadro inteiro, com zoom e filtro por turma. Quando há uma contribuição esperando (veja `setDraft`), ela chega
 * selecionada em um lugar livre, e o autor a move e redimensiona como uma camada em um editor de imagens antes de
 * confirmar.
 */
export function Mural({ contributions }: { contributions: Contribution[] }) {
  // O quadro se alarga sozinho conforme as contribuições aprovadas o preenchem.
  const board = useMemo(() => boardFor(contributions), [contributions]);
  const turmas = useMemo(
    () => [...new Set(contributions.map((c) => c.turma))].sort(),
    [contributions],
  );
  const frameRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const lastSize = useRef<Size | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const portraitTouch = useSyncExternalStore(
    subscribePortraitTouch,
    isPortraitTouch,
    () => false,
  );
  const rotated = fullscreen && portraitTouch;
  // Os callbacks do ResizeObserver são criados uma vez só e precisam do valor atual.
  const rotatedRef = useRef(rotated);
  rotatedRef.current = rotated;
  // Fixo, o mural sai do fluxo e encurta a página, o que faz o navegador puxar a rolagem para cima; ela é guardada
  // antes, porque depois da renderização já mudou.
  const scrollBeforeFullscreen = useRef(0);
  const [view, setView] = useState<View | null>(null);
  const viewRef = useRef(view);
  viewRef.current = view;
  const [turma, setTurma] = useState<string | null>(null);
  const [inspected, setInspected] = useState<Contribution | null>(null);
  const [draft, setDraftState] = useState<Draft | null>(getDraft);
  const [placed, setPlaced] = useState<Rect | null>(() => {
    if (!draft) return null;
    const size = contributionSize(draft.width, draft.height);
    // Um lugar livre aleatório em vez do mais central: senão, quem confirma sem mover a contribuição pediria sempre a
    // mesma área.
    const spots = freeSpots(size, contributions, board);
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

  // Girada, a viewport aparece na tela com largura e altura trocadas.
  const viewportSize = (): Size => {
    const box = viewportRef.current!.getBoundingClientRect();
    return rotatedRef.current
      ? { width: box.height, height: box.width }
      : { width: box.width, height: box.height };
  };

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    lastSize.current = viewportSize();
    setView(
      zoomedOutView(lastSize.current, board, initialFocus.current ?? undefined),
    );
    // Os limites de zoom dependem do tamanho da viewport, então um redimensionamento os reaplica.
    const resize = new ResizeObserver(() => {
      const from = lastSize.current!;
      const to = viewportSize();
      lastSize.current = to;
      setView((v) => v && resizeView(v, from, to, board));
    });
    resize.observe(viewport);
    return () => resize.disconnect();
  }, [board]);

  useEffect(() => {
    if (!fullscreen) return;
    const root = document.documentElement;
    const overflow = root.style.overflow;
    // Na camada fixa (iPhone), a página atrás continuaria rolando.
    root.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) =>
      event.key === "Escape" && setFullscreen(false);
    // O navegador sai da tela cheia sozinho com o Esc ou o gesto de voltar.
    const onFullscreenChange = () =>
      !document.fullscreenElement && setFullscreen(false);
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => {
      root.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      const restoreScroll = () =>
        window.scrollTo(0, scrollBeforeFullscreen.current);
      // Ao sair da tela cheia, o navegador restaura a rolagem dele, que passaria por cima desta.
      if (document.fullscreenElement)
        void document.exitFullscreen().then(restoreScroll);
      else restoreScroll();
    };
  }, [fullscreen]);

  async function enterFullscreen() {
    scrollBeforeFullscreen.current = window.scrollY;
    setFullscreen(true);
    // Sem a API de tela cheia em elementos (Safari do iPhone), a camada fixa cobrindo a página faz o papel dela.
    if (!frameRef.current?.requestFullscreen) return;
    try {
      await frameRef.current.requestFullscreen({ navigationUI: "hide" });
      // Só funciona em tela cheia, e só no celular: no PC a promessa é rejeitada.
      await (window.screen.orientation as LockableOrientation).lock?.(
        "landscape",
      );
    } catch {
      // Recusado pelo navegador: a camada fixa e o giro do conteúdo continuam valendo.
    }
  }

  const local = (event: PointerEvent): Point => {
    const box = viewportRef.current!.getBoundingClientRect();
    // Girado 90° no sentido horário, o canto superior esquerdo da viewport fica no canto superior direito da caixa.
    return rotatedRef.current
      ? { x: event.clientY - box.top, y: box.right - event.clientX }
      : { x: event.clientX - box.left, y: event.clientY - box.top };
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
      // Pinça: escala pela mudança na distância entre os dedos, em torno do ponto médio, e acompanha o ponto médio
      // quando ele se move.
      const [, o] = other;
      const factor =
        Math.hypot(p.x - o.x, p.y - o.y) /
        Math.max(1, Math.hypot(previous.x - o.x, previous.y - o.y));
      const mid = { x: (p.x + o.x) / 2, y: (p.y + o.y) / 2 };
      const midShift = { x: (p.x - previous.x) / 2, y: (p.y - previous.y) / 2 };
      setView((v) => {
        if (!v) return v;
        const size = viewportSize();
        const zoomed = zoomAt(v, factor, mid, size, board);
        return clampView(
          { ...zoomed, x: zoomed.x + midShift.x, y: zoomed.y + midShift.y },
          size,
          board,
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
          board,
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
    // A caixa de seleção fica dentro da viewport do quadro: impede que os arrastos dela também movam o quadro.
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
            board,
          )
        : resizeFromCorner(current.origin, current.corner, point, board),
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
          board,
        ),
    );
  }

  const placedValid = !!placed && canPlace(placed, contributions, board);
  const editing = !!draft && !!placed && !sent;
  // A caixa de seleção, as alças e o botão ficam no espaço da tela, então mantêm o tamanho em qualquer zoom.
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
    <>
      <Toaster />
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
        ref={frameRef}
        className={fullscreen ? "fixed inset-0 z-50 bg-ink" : undefined}
      >
        {/* O giro fica neste elemento, não no da tela cheia: o navegador impõe posição e tamanho ao elemento em tela
            cheia. */}
        <div
          className={
            fullscreen
              ? `flex flex-col p-3 ${rotated ? "absolute top-0 left-full h-[100dvw] w-[100dvh] origin-top-left rotate-90" : "size-full pb-[max(0.75rem,env(safe-area-inset-bottom))]"}`
              : undefined
          }
        >
          <div
            ref={viewportRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={(event) =>
              pointers.current.delete(event.pointerId)
            }
            // O toque dispara um leave depois de cada toque, o que apagaria o nome que o toque acabou de mostrar.
            onPointerLeave={(event) =>
              event.pointerType === "mouse" && setInspected(null)
            }
            style={fullscreen ? undefined : { aspectRatio: VIEWPORT_ASPECT }}
            // Fora da tela cheia, arrastar na vertical rola a página; nela, não há página para rolar.
            className={`relative w-full cursor-grab overflow-hidden bg-whiteboard select-none active:cursor-grabbing ${fullscreen ? "min-h-0 flex-1 touch-none" : "touch-pan-y"}`}
          >
            {view && (
              <div
                className="absolute top-0 left-0 origin-top-left"
                style={{
                  width: board.width,
                  height: board.height,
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
                    className={`pointer-events-none absolute object-contain ${sent ? "outline-2 outline-offset-8 outline-accent outline-dashed" : ""}`}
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
                  className={`absolute cursor-move touch-none border ${placedValid ? "border-accent" : "border-muted"}`}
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
                      className={`absolute size-3 touch-none border bg-white ${cursor} ${placedValid ? "border-accent" : "border-muted"} ${corner.includes("n") ? "-top-1.5" : "-bottom-1.5"} ${corner.includes("w") ? "-left-1.5" : "-right-1.5"}`}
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
                    onClick={() => {
                      // Em tela cheia, só o mural aparece: o diálogo, fora dele, ficaria escondido.
                      setFullscreen(false);
                      setSubmitting(true);
                    }}
                    aria-label="Confirmar"
                    title={
                      placedValid
                        ? "Confirmar"
                        : "Não cabe aqui: está em cima de outra contribuição"
                    }
                    className={`${PLACEMENT_BUTTON_CLASS} hover:bg-accent`}
                  >
                    <Check />
                  </Button>
                  <Button
                    size="icon"
                    variant="secondary"
                    onClick={cancelPlacement}
                    aria-label="Cancelar"
                    title="Cancelar"
                    className={`${PLACEMENT_BUTTON_CLASS} hover:bg-deep`}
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
                {
                  label: "Aumentar zoom",
                  icon: Plus,
                  onClick: () => zoomBy(1.4),
                },
                fullscreen
                  ? {
                      label: "Sair da tela cheia",
                      icon: Minimize,
                      onClick: () => setFullscreen(false),
                    }
                  : {
                      label: "Tela cheia",
                      icon: Maximize,
                      onClick: () => void enterFullscreen(),
                    },
              ].map(({ label, icon: Icon, onClick }) => (
                <button
                  key={label}
                  type="button"
                  title={label}
                  aria-label={label}
                  onClick={onClick}
                  className="border border-paper/30 p-2 hover:border-accent"
                >
                  <Icon className="size-4" />
                </button>
              ))}
            </div>
          </div>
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
    </>
  );
}
