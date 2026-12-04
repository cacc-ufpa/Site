import {
  gridLine,
  movePackets,
  multiply,
  orthonormalize,
  packetPosition,
  projector,
  randomGraph,
  rotation,
  seededRandom,
  type Matrix,
  type Packet,
  type Vector,
} from "@/scripts/graph-3d";

/**
 * O grafo é desenhado numa grade de células, como o Jogo da Vida do rodapé: cada célula acesa é um quadrado um pouco
 * menor que ela, e o espaço que sobra faz as arestas parecerem pontilhadas, entre o ASCII e uma linha contínua.
 */
const CELL_PX = 3;
const DOT_PX = 2;
/** Lado, em células, dos nós (no fundo e na frente) e das mensagens. */
const NODE_CELLS = [2, 3] as const;
const PACKET_CELLS = 2;
const FRAME_MS = 1000 / 30;
/** Área do hero, em pixels quadrados, para cada nó: telas maiores ganham mais nós, dentro dos limites abaixo. */
const PX_PER_NODE = 5000;
const MIN_NODES = 80;
const MAX_NODES = 240;
const NEIGHBORS = 3;
const SEED = 2026;
/** Uma mensagem para cada tantos nós, para a rede maior não parecer parada. */
const NODES_PER_PACKET = 12;
/** Arestas percorridas por segundo por cada mensagem. */
const PACKET_SPEED = 0.6;
const DRAG_RADIANS_PER_PX = 0.005;
/** Giro quando ninguém mexe: em torno de um eixo quase vertical, em radianos por segundo. */
const IDLE_SPIN: Vector = [0.02, 0.12, 0];
/** Tempo para a velocidade deixada pelo arrasto voltar ao giro de repouso. */
const SPIN_SETTLE_MS = 1500;
const START = rotation([1, 0, 0], 0.3);
/**
 * Como a chuva binária, o grafo fica mais fraco no centro do hero, onde estão o mascote e o texto: opacidade mínima e a
 * distância ao centro em que o esmaecimento começa e termina (1 é o canto do hero).
 */
const CENTER_FADE = { min: 0.25, from: 0.15, to: 0.7 };

/** Altura do grafo: o hero mais o que o canvas passa dele, embaixo e, simetricamente, em cima. */
const graphHeight = (hero: HTMLElement, canvas: HTMLCanvasElement) =>
  2 * canvas.clientHeight - hero.clientHeight;

const mix = (from: Vector, to: Vector, amount: number): Vector => [
  from[0] + (to[0] - from[0]) * amount,
  from[1] + (to[1] - from[1]) * amount,
  from[2] + (to[2] - from[2]) * amount,
];

/**
 * Grafo 3D no fundo do hero, no canvas `[data-hero-graph]`, que desce além do hero por trás da seção seguinte: nós ligados aos vizinhos mais próximos, com
 * mensagens na cor de destaque andando pelas arestas, desenhados numa grade de células. O que está mais perto fica
 * mais claro e, nos nós, maior. Gira sozinho devagar; arrastar o hero gira o grafo, que segue
 * com a inércia do arrasto ao soltar. No toque, só o arrasto horizontal gira, para o vertical continuar rolando a
 * página. Só anima enquanto está na tela.
 */
export function initHeroGraph(): () => void {
  const hero = document.querySelector<HTMLElement>("[data-hero]");
  const canvas = document.querySelector<HTMLCanvasElement>(
    "canvas[data-hero-graph]",
  );
  const context = canvas?.getContext("2d");
  if (!hero || !canvas || !context) return () => {};
  const styles = getComputedStyle(canvas);
  const textColor = styles.getPropertyValue("--color-paper").trim();
  const accentColor = styles.getPropertyValue("--color-accent").trim();
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const idleSpin: Vector = reducedMotion ? [0, 0, 0] : IDLE_SPIN;

  let random = seededRandom(SEED);
  let graph = randomGraph(0, NEIGHBORS, random);
  let packets: Packet[] = [];
  let width = 1;
  let height = 1;
  let heroHeight = 1;
  let radii: Vector = [1, 1, 1];
  let orientation: Matrix = START;
  /** Velocidade angular em radianos por segundo, em torno dos eixos da tela. */
  let spin: Vector = idleSpin;
  let dragging: { id: number; x: number; y: number; at: number } | null = null;
  let animation = 0;
  let lastFrame = 0;

  const turn = (angularVelocity: Vector, seconds: number) => {
    const angle = Math.hypot(...angularVelocity) * seconds;
    if (angle)
      orientation = orthonormalize(
        multiply(rotation(angularVelocity, angle), orientation),
      );
  };

  const draw = () => {
    const project = projector(orientation, radii, width / 2, heroHeight / 2);
    const nodes = graph.nodes.map(project);
    const fade = ([x, y]: Vector) => {
      const distance = Math.hypot(
        (x - width / 2) / (width * Math.SQRT1_2),
        (y - heroHeight / 2) / (heroHeight * Math.SQRT1_2),
      );
      const t =
        (distance - CENTER_FADE.from) / (CENTER_FADE.to - CENTER_FADE.from);
      return (
        CENTER_FADE.min + (1 - CENTER_FADE.min) * Math.min(1, Math.max(0, t))
      );
    };
    const cellOf = (value: number) => Math.floor(value / CELL_PX);
    /** Acende um bloco de `size` × `size` células centrado na célula de um ponto. */
    const block = ([x, y]: Vector, size: number) => {
      const col = cellOf(x) - Math.floor((size - 1) / 2);
      const row = cellOf(y) - Math.floor((size - 1) / 2);
      const side = size * CELL_PX - (CELL_PX - DOT_PX);
      context.fillRect(col * CELL_PX, row * CELL_PX, side, side);
    };
    context.clearRect(0, 0, width, height);
    context.fillStyle = textColor;
    for (const [a, b] of graph.edges) {
      const from = nodes[a]!;
      const to = nodes[b]!;
      const middle: Vector = [
        (from[0] + to[0]) / 2,
        (from[1] + to[1]) / 2,
        (from[2] + to[2]) / 2,
      ];
      context.globalAlpha = (0.03 + 0.17 * middle[2]) * fade(middle);
      gridLine(
        cellOf(from[0]),
        cellOf(from[1]),
        cellOf(to[0]),
        cellOf(to[1]),
        (col, row) =>
          context.fillRect(col * CELL_PX, row * CELL_PX, DOT_PX, DOT_PX),
      );
    }
    // Do fundo para a frente, para os nós mais próximos cobrirem os mais distantes.
    for (const node of [...nodes].sort((a, b) => a[2] - b[2])) {
      context.globalAlpha = (0.15 + 0.4 * node[2]) * fade(node);
      block(
        node,
        Math.round(NODE_CELLS[0] + (NODE_CELLS[1] - NODE_CELLS[0]) * node[2]),
      );
    }
    context.fillStyle = accentColor;
    for (const packet of packets) {
      const point = project(packetPosition(graph, packet));
      context.globalAlpha = (0.45 + 0.3 * point[2]) * fade(point);
      block(point, PACKET_CELLS);
    }
  };

  const tick = (now: number) => {
    animation = requestAnimationFrame(tick);
    const elapsed = lastFrame ? now - lastFrame : FRAME_MS;
    if (elapsed < FRAME_MS) return;
    lastFrame = now;
    const seconds = Math.min(elapsed, 100) / 1000;
    if (!dragging) {
      spin = mix(spin, idleSpin, 1 - Math.exp(-elapsed / SPIN_SETTLE_MS));
      turn(spin, seconds);
    }
    movePackets(graph, packets, PACKET_SPEED * seconds, random);
    draw();
  };

  /**
   * Refaz o grafo no formato da tela: largo e fundo como o hero, para continuar cobrindo a tela ao girar em torno do
   * eixo vertical. Centrado no hero, ele desce até o fim do canvas, que passa do hero, e sobe o mesmo tanto, cortado no
   * topo. A mesma semente dá o mesmo grafo para o mesmo tamanho.
   */
  const build = () => {
    const shape: Vector = [width / 2, graphHeight(hero, canvas) / 2, width / 2];
    const radius = Math.max(...shape);
    radii = [radius, radius, radius];
    random = seededRandom(SEED);
    const nodeCount = Math.round(
      Math.min(
        MAX_NODES,
        Math.max(MIN_NODES, (shape[0] * shape[1] * 4) / PX_PER_NODE),
      ),
    );
    graph = randomGraph(nodeCount, NEIGHBORS, random, shape);
    packets = Array.from(
      { length: Math.round(nodeCount / NODES_PER_PACKET) },
      () => {
        const edge = Math.floor(random() * graph.edges.length);
        return { edge, from: graph.edges[edge]![0], progress: random() };
      },
    );
  };

  const resize = () => {
    // Na troca de página o canvas chega a ser medido com tamanho zero, o que zeraria a forma do grafo e espalharia NaN
    // pelas contas. Espera a próxima medição.
    if (!canvas.clientWidth || !canvas.clientHeight || !hero.clientHeight)
      return;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    heroHeight = hero.clientHeight;
    build();
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    draw();
  };

  const onPointerDown = (event: PointerEvent) => {
    // Links, botões e o texto continuam clicáveis e selecionáveis.
    const target = event.target as Element;
    if (event.button !== 0 || target.closest("a, button, p")) return;
    dragging = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      at: event.timeStamp,
    };
    spin = [0, 0, 0];
    hero.setPointerCapture(event.pointerId);
    hero.toggleAttribute("data-dragging", true);
  };
  const onPointerMove = (event: PointerEvent) => {
    if (!dragging || event.pointerId !== dragging.id) return;
    const dx = event.clientX - dragging.x;
    const dy = event.pointerType === "touch" ? 0 : event.clientY - dragging.y;
    const step: Vector = [
      dy * DRAG_RADIANS_PER_PX,
      dx * DRAG_RADIANS_PER_PX,
      0,
    ];
    turn(step, 1);
    const seconds = Math.max(event.timeStamp - dragging.at, 1) / 1000;
    // Suavizada para que o último movimento antes de soltar não decida sozinho a inércia.
    spin = mix(spin, [step[0] / seconds, step[1] / seconds, 0], 0.5);
    dragging = {
      ...dragging,
      x: event.clientX,
      y: event.clientY,
      at: event.timeStamp,
    };
    if (reducedMotion) draw();
  };
  const onPointerUp = (event: PointerEvent) => {
    if (!dragging || event.pointerId !== dragging.id) return;
    // Um ponteiro parado antes de soltar não deve arremessar o grafo.
    if (event.timeStamp - dragging.at > 100 || reducedMotion) spin = [0, 0, 0];
    dragging = null;
    hero.removeAttribute("data-dragging");
  };
  hero.addEventListener("pointerdown", onPointerDown);
  hero.addEventListener("pointermove", onPointerMove);
  hero.addEventListener("pointerup", onPointerUp);
  hero.addEventListener("pointercancel", onPointerUp);

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  // Com movimento reduzido, o grafo fica parado e as mensagens não andam; arrastar ainda gira.
  const visibility = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(animation);
    lastFrame = 0;
    if (entry?.isIntersecting && !reducedMotion)
      animation = requestAnimationFrame(tick);
  });
  visibility.observe(canvas);
  return () => {
    hero.removeEventListener("pointerdown", onPointerDown);
    hero.removeEventListener("pointermove", onPointerMove);
    hero.removeEventListener("pointerup", onPointerUp);
    hero.removeEventListener("pointercancel", onPointerUp);
    resizeObserver.disconnect();
    visibility.disconnect();
    cancelAnimationFrame(animation);
  };
}
