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
/**
 * Os boids andam a no máximo 35 px/s, então 30 quadros por segundo já parecem contínuos e poupam o celular de desenhar
 * a tela inteira a 60 ou 120 Hz. É 30 ms, e não 1000/30, porque os quadros de 60 Hz chegam a cada ~16,7 ms: com
 * 33,3 ms, a soma de dois deles às vezes ficaria abaixo do limite e pularia para um a cada três.
 */
const MIN_FRAME_MS = 30;
/**
 * Escala máxima do canvas em relação aos pixels CSS. Celulares têm `devicePixelRatio` 3, o que daria uns 3 milhões de
 * pixels apagados e redesenhados a cada quadro; linhas finas e translúcidas no fundo não ficam visivelmente piores em
 * 1,5, com um quarto dos pixels.
 */
const MAX_SCALE = 1.5;
/** Passos simulados antes da primeira pintura, para o enxame já aparecer organizado em bandos. */
const WARMUP_STEPS = 240;
const WARMUP_STEP_S = 1 / 30;
/**
 * Tempo de aquecimento por quadro. De uma vez só, os 240 passos levam uns 180 ms com 600 boids no desktop (mais no
 * celular) e travariam a transição da troca de página no meio; em fatias de 4 ms, sobra a maior parte de cada quadro
 * para a animação.
 */
const WARMUP_BUDGET_MS = 4;

/**
 * Um enxame de boids na cor de destaque, no `canvas.swarm-background` fixo atrás da página de contribuidores. Os boids
 * fogem do ponteiro do mouse. Com movimento reduzido, mostra um quadro parado. O canvas só recebe `data-ready`, que o
 * faz aparecer, depois do aquecimento.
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
  let warmupLeft = WARMUP_STEPS;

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
    frame = requestAnimationFrame(tick);
    if (last && now - last < MIN_FRAME_MS) return;
    const dt = last ? Math.min((now - last) / 1000, MAX_STEP_S) : 0;
    last = now;
    swarm?.step(dt, pointer);
    draw();
  };

  const warmUp = () => {
    if (!swarm) return;
    const deadline = performance.now() + WARMUP_BUDGET_MS;
    while (warmupLeft > 0 && performance.now() < deadline) {
      swarm.step(WARMUP_STEP_S);
      warmupLeft--;
    }
    if (warmupLeft > 0) {
      frame = requestAnimationFrame(warmUp);
      return;
    }
    draw();
    canvas.dataset.ready = "";
    if (!reducedMotion) frame = requestAnimationFrame(tick);
  };

  const resize = () => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const scale = Math.min(window.devicePixelRatio || 1, MAX_SCALE);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    if (swarm) {
      swarm.resize(width, height);
      draw();
    } else {
      const count = Math.round((width * height) / AREA_PER_BOID_PX);
      swarm = new Swarm(
        width,
        height,
        Math.min(MAX_BOIDS, Math.max(MIN_BOIDS, count)),
      );
      frame = requestAnimationFrame(warmUp);
    }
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
