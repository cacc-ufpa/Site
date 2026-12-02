import { BinaryRain } from "@/scripts/binary-rain";
import { RevealShape } from "@/scripts/reveal-shape";

const COL_PX = 18;
const ROW_PX = 20;
const FONT_PX = 14;
const STEP_MS = 70;
/**
 * Passos executados antes da primeira pintura, para que a chuva já esteja caindo em vez de começar de uma tela vazia.
 */
const WARMUP_STEPS = 60;
const REVEAL_RADIUS_PX = 110;
/** Tempo para a revelação crescer quando o ponteiro entra. */
const REVEAL_GROW_MS = 400;
/** Tempo para uma célula totalmente revelada, que o ponteiro deixou, desaparecer por completo, deixando um rastro. */
const TRAIL_FADE_MS = 1000;
/**
 * Chance, por passo, de um bit sob o ponteiro se inverter, para que a área sob um ponteiro parado continue mudando. O
 * rastro atrás dele não é alterado, então continua mostrando os bits revelados ali.
 */
const REVEAL_FLIP_CHANCE = 0.08;
/**
 * Deslocamento do ponteiro que remodela completamente o contorno da revelação; movimentos menores o curvam
 * proporcionalmente menos.
 */
const RESHAPE_DISTANCE_PX = 60;
/** Abaixo disto, uma célula revelada conta como apagada. */
const MIN_REVEAL = 0.02;

type Point = { x: number; y: number };

const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

/**
 * 0s e 1s caindo na cor de destaque, com o dígito na frente de cada gota na cor do texto, nos dois canvas de
 * BinaryRainBackground.astro. A chuva só roda enquanto está na tela. Mover o mouse sobre o elemento pai revela os bits
 * ocultos que a grade guarda em volta do ponteiro, deixando um rastro que se apaga.
 */
export function initBinaryRain(): () => void {
  const canvas = document.querySelector<HTMLCanvasElement>(
    "canvas.binary-rain-background",
  );
  const revealCanvas =
    document.querySelector<HTMLCanvasElement>("canvas.bit-reveal");
  const context = canvas?.getContext("2d");
  const revealContext = revealCanvas?.getContext("2d");
  const host = canvas?.parentElement;
  if (!canvas || !revealCanvas || !context || !revealContext || !host)
    return () => {};
  const styles = getComputedStyle(canvas);
  const accentColor = styles.getPropertyValue("--color-accent").trim();
  const textColor = styles.getPropertyValue("--color-paper").trim();
  const font = `${FONT_PX}px ${styles.getPropertyValue("--font-mono").trim()}`;
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  let rain = new BinaryRain(1, 1);
  /**
   * Quanto cada célula está revelada, de 0 a 1: definido pelo ponteiro, depois se apagando com o tempo em um rastro.
   */
  let revealed = new Float32Array(1);
  let pointer: Point | null = null;
  const shape = new RevealShape();
  let hovering = false;
  /** Cresce de 0 a 1 depois que o ponteiro entra, escalando o raio e a opacidade da revelação. */
  let strength = 0;
  let frame = 0;
  let revealFrame = 0;
  let lastRevealFrame = 0;
  let lastStep = 0;

  const prepare = (target: CanvasRenderingContext2D) => {
    target.clearRect(0, 0, rain.cols * COL_PX, rain.rows * ROW_PX);
    target.font = font;
    target.textAlign = "center";
    target.textBaseline = "middle";
  };
  const drawDigit = (target: CanvasRenderingContext2D, i: number) =>
    target.fillText(
      String(rain.digits[i]),
      ((i % rain.cols) + 0.5) * COL_PX,
      (Math.floor(i / rain.cols) + 0.5) * ROW_PX,
    );

  const drawRain = () => {
    prepare(context);
    rain.brightness.forEach((value, i) => {
      if (value < 0.05) return;
      const col = i % rain.cols;
      const row = Math.floor(i / rain.cols);
      context.globalAlpha = value;
      context.fillStyle =
        row === Math.floor(rain.heads[col]!) ? textColor : accentColor;
      drawDigit(context, i);
    });
  };

  const drawReveal = () => {
    prepare(revealContext);
    revealContext.fillStyle = accentColor;
    revealed.forEach((value, i) => {
      if (value < MIN_REVEAL) return;
      revealContext.globalAlpha = value;
      drawDigit(revealContext, i);
    });
  };

  /**
   * Chama `visit` para cada célula sob a mancha de revelação do ponteiro, com a sua distância de 0 (centro) a 1
   * (borda).
   */
  const forEachCellUnderPointer = (
    visit: (col: number, row: number, distance: number) => void,
  ) => {
    const radius = REVEAL_RADIUS_PX * easeOutCubic(strength);
    if (!hovering || !pointer || radius <= 0) return;
    const { x, y } = pointer;
    const reach = radius * shape.maxScale;
    const firstCol = Math.max(0, Math.floor((x - reach) / COL_PX));
    const lastCol = Math.min(rain.cols - 1, Math.floor((x + reach) / COL_PX));
    const firstRow = Math.max(0, Math.floor((y - reach) / ROW_PX));
    const lastRow = Math.min(rain.rows - 1, Math.floor((y + reach) / ROW_PX));
    for (let row = firstRow; row <= lastRow; row++) {
      for (let col = firstCol; col <= lastCol; col++) {
        const dx = (col + 0.5) * COL_PX - x;
        const dy = (row + 0.5) * ROW_PX - y;
        const distance =
          Math.hypot(dx, dy) / (radius * shape.scaleAt(Math.atan2(dy, dx)));
        if (distance < 1) visit(col, row, distance);
      }
    }
  };

  /**
   * Eleva as células sob o ponteiro ao seu nível de revelação; células já mais brilhantes por causa do rastro mantêm o
   * delas.
   */
  const stamp = () =>
    forEachCellUnderPointer((col, row, distance) => {
      const i = row * rain.cols + col;
      revealed[i] = Math.max(revealed[i]!, (1 - distance) * strength);
    });

  /** Roda a cada frame enquanto há hover ou enquanto um rastro ainda está se apagando, e depois para. */
  const animateReveal = (now: number) => {
    revealFrame = 0;
    const elapsed = lastRevealFrame ? now - lastRevealFrame : 0;
    lastRevealFrame = now;
    // Com movimento reduzido, nada cresce nem permanece: a revelação só acompanha o ponteiro.
    const fade = reducedMotion ? 1 : elapsed / TRAIL_FADE_MS;
    let lit = false;
    for (let i = 0; i < revealed.length; i++) {
      revealed[i] = Math.max(0, revealed[i]! - fade);
      if (revealed[i]! >= MIN_REVEAL) lit = true;
    }
    if (hovering && pointer) {
      strength = reducedMotion
        ? 1
        : Math.min(1, strength + elapsed / REVEAL_GROW_MS);
      stamp();
      lit = true;
    }
    drawReveal();
    if (lit) revealFrame = requestAnimationFrame(animateReveal);
    else lastRevealFrame = 0;
  };
  const startReveal = () => {
    if (!revealFrame) revealFrame = requestAnimationFrame(animateReveal);
  };

  const tick = (now: number) => {
    if (now - lastStep >= STEP_MS) {
      lastStep = now;
      rain.step();
      drawRain();
      forEachCellUnderPointer((col, row) => {
        if (Math.random() < REVEAL_FLIP_CHANCE) rain.flip(col, row);
      });
    }
    frame = requestAnimationFrame(tick);
  };

  const resize = () => {
    const cols = Math.ceil(canvas.clientWidth / COL_PX);
    const rows = Math.ceil(canvas.clientHeight / ROW_PX);
    if (cols === rain.cols && rows === rain.rows) return;
    rain = new BinaryRain(cols, rows);
    revealed = new Float32Array(cols * rows);
    for (let i = 0; i < WARMUP_STEPS; i++) rain.step();
    const scale = window.devicePixelRatio || 1;
    for (const [target, element] of [
      [context, canvas],
      [revealContext, revealCanvas],
    ] as const) {
      element.width = Math.round(cols * COL_PX * scale);
      element.height = Math.round(rows * ROW_PX * scale);
      target.setTransform(scale, 0, 0, scale, 0, 0);
    }
    drawRain();
    drawReveal();
  };

  // O toque não tem hover: um dedo só passa arrastando ao rolar, então a revelação só piscaria.
  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    const bounds = canvas.getBoundingClientRect();
    const next = {
      x: event.clientX - bounds.left,
      y: event.clientY - bounds.top,
    };
    if (pointer && hovering) {
      const moved = Math.hypot(next.x - pointer.x, next.y - pointer.y);
      shape.drift(Math.min(1, moved / RESHAPE_DISTANCE_PX));
    }
    pointer = next;
    hovering = true;
    startReveal();
  };
  const onPointerLeave = () => {
    hovering = false;
    // A próxima entrada cresce de novo; o que já está revelado se apaga como rastro.
    strength = 0;
  };
  host.addEventListener("pointermove", onPointerMove);
  host.addEventListener("pointerleave", onPointerLeave);

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  // Com movimento reduzido, o frame pré-aquecido fica como um padrão parado; a revelação ainda acompanha o ponteiro.
  const visibility = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (entry?.isIntersecting && !reducedMotion)
      frame = requestAnimationFrame(tick);
  });
  visibility.observe(canvas);
  return () => {
    host.removeEventListener("pointermove", onPointerMove);
    host.removeEventListener("pointerleave", onPointerLeave);
    resizeObserver.disconnect();
    visibility.disconnect();
    cancelAnimationFrame(frame);
    cancelAnimationFrame(revealFrame);
  };
}
