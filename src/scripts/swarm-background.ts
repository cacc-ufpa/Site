import { Swarm } from "@/scripts/swarm";

/** Área de tela por boid: o enxame fica com a mesma densidade em qualquer tamanho de janela. */
const AREA_PER_BOID_PX = 3000;
const MIN_BOIDS = 80;
const MAX_BOIDS = 600;
/** Cada boid é um chevron, como o `>` de um terminal, apontando para onde vai. */
const CHEVRON_LENGTH_PX = 4;
const CHEVRON_WIDTH_PX = 3.5;
const CHEVRON_OPACITY = 0.3;
/**
 * Vizinhos a menos disso se ligam por uma linha fina, mais forte quanto mais perto, então cada bando aparece como uma
 * constelação que se reorganiza.
 */
const LINK_PX = 40;
const LINK_OPACITY = 0.12;
/** Faixas de opacidade das ligações: cada faixa é um único traço no canvas, em vez de um por ligação. */
const LINK_BANDS = 4;
const LINE_PX = 1;
/** Um quadro lento (aba voltando do segundo plano) não pode fazer os boids saltarem. */
const MAX_STEP_S = 1 / 20;
/** Passos simulados antes da primeira pintura, para o enxame já aparecer organizado em bandos. */
const WARMUP_STEPS = 240;

/**
 * Um enxame de boids na cor de destaque, no `canvas.swarm-background` fixo atrás da página de contribuidores. Os boids
 * fogem do ponteiro do mouse. Com movimento reduzido, mostra um quadro parado.
 */
export function initSwarmBackground(): () => void {
  const canvas = document.querySelector<HTMLCanvasElement>(
    "canvas.swarm-background",
  );
  const context = canvas?.getContext("2d");
  if (!canvas || !context) return () => {};
  const color = getComputedStyle(canvas)
    .getPropertyValue("--color-accent")
    .trim();
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  let swarm: Swarm | null = null;
  let pointer: { x: number; y: number } | null = null;
  let frame = 0;
  let last = 0;

  const drawLinks = (current: Swarm) => {
    const bands = Array.from({ length: LINK_BANDS }, () => new Path2D());
    for (const [a, b, distance] of current.pairs(LINK_PX)) {
      const closeness = 1 - distance / LINK_PX;
      const band = Math.min(LINK_BANDS - 1, Math.floor(closeness * LINK_BANDS));
      bands[band]!.moveTo(a.x, a.y);
      bands[band]!.lineTo(b.x, b.y);
    }
    bands.forEach((path, band) => {
      context.globalAlpha = (LINK_OPACITY * (band + 1)) / LINK_BANDS;
      context.stroke(path);
    });
  };

  const drawChevrons = (current: Swarm) => {
    const path = new Path2D();
    for (const { x, y, vx, vy } of current.boids) {
      const speed = Math.hypot(vx, vy) || 1;
      const ux = vx / speed;
      const uy = vy / speed;
      const backX = x - ux * CHEVRON_LENGTH_PX;
      const backY = y - uy * CHEVRON_LENGTH_PX;
      path.moveTo(backX - uy * CHEVRON_WIDTH_PX, backY + ux * CHEVRON_WIDTH_PX);
      path.lineTo(x, y);
      path.lineTo(backX + uy * CHEVRON_WIDTH_PX, backY - ux * CHEVRON_WIDTH_PX);
    }
    context.globalAlpha = CHEVRON_OPACITY;
    context.stroke(path);
  };

  const draw = () => {
    if (!swarm) return;
    context.clearRect(0, 0, swarm.width, swarm.height);
    context.strokeStyle = color;
    context.lineWidth = LINE_PX;
    context.lineCap = "round";
    context.lineJoin = "round";
    drawLinks(swarm);
    drawChevrons(swarm);
  };

  const tick = (now: number) => {
    const dt = last ? Math.min((now - last) / 1000, MAX_STEP_S) : 0;
    last = now;
    swarm?.step(dt, pointer);
    draw();
    frame = requestAnimationFrame(tick);
  };

  const resize = () => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const scale = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    if (swarm) {
      swarm.resize(width, height);
    } else {
      const count = Math.round((width * height) / AREA_PER_BOID_PX);
      swarm = new Swarm(
        width,
        height,
        Math.min(MAX_BOIDS, Math.max(MIN_BOIDS, count)),
      );
      for (let i = 0; i < WARMUP_STEPS; i++) swarm.step(1 / 30);
    }
    draw();
  };

  const onPointerMove = (event: PointerEvent) => {
    // No toque, o dedo rola a página; fugir dele só faria o enxame tremer.
    pointer =
      event.pointerType === "mouse"
        ? { x: event.clientX, y: event.clientY }
        : null;
  };
  const onPointerLeave = () => {
    pointer = null;
  };

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  if (!reducedMotion) {
    window.addEventListener("pointermove", onPointerMove);
    document.documentElement.addEventListener("pointerleave", onPointerLeave);
    frame = requestAnimationFrame(tick);
  }
  return () => {
    resizeObserver.disconnect();
    window.removeEventListener("pointermove", onPointerMove);
    document.documentElement.removeEventListener(
      "pointerleave",
      onPointerLeave,
    );
    cancelAnimationFrame(frame);
  };
}
