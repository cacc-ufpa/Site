// Geometria pura do quadro, sem imports: o site, os testes e o script de aprovação (Node puro) a executam, então uma
// contribuição é validada pelas mesmas regras onde quer que seja posicionada.

export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface Rect extends Point, Size {}

/** O quadro mantém esta altura e cresce para os lados, porque no celular arrastar na vertical rola a página. */
export const BOARD_HEIGHT = 1200;
export const MIN_BOARD_WIDTH = 2400;
/** Largura acrescentada cada vez que o quadro enche. */
export const BOARD_GROWTH = 600;
/** Proporção da janela visível; constante, para que a seção mantenha a altura conforme o quadro cresce. */
export const VIEWPORT_ASPECT = MIN_BOARD_WIDTH / BOARD_HEIGHT;

/** Maior área que uma contribuição pode ocupar, para que ninguém cubra o quadro com uma imagem enorme. */
export const MAX_CONTRIBUTION_AREA = 320 * 320;
/** Menor lado que uma contribuição pode ter, para que continue visível com o zoom mínimo. */
export const MIN_CONTRIBUTION_SIDE = 40;
/** Espaço vazio mantido em volta de cada contribuição, para que as vizinhas nunca se encostem. */
export const CONTRIBUTION_GAP = 12;
/** Grade, em unidades do quadro, na qual os lugares livres são procurados. */
const SPOT_STEP = 20;

const LARGEST = {
  width: Math.sqrt(MAX_CONTRIBUTION_AREA),
  height: Math.sqrt(MAX_CONTRIBUTION_AREA),
};

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

export function overlaps(a: Rect, b: Rect, gap = 0): boolean {
  return (
    a.x < b.x + b.width + gap &&
    b.x < a.x + a.width + gap &&
    a.y < b.y + b.height + gap &&
    b.y < a.y + a.height + gap
  );
}

export function canPlace(
  rect: Rect,
  placed: readonly Rect[],
  board: Size,
): boolean {
  const insideBoard =
    rect.x >= 0 &&
    rect.y >= 0 &&
    rect.x + rect.width <= board.width &&
    rect.y + rect.height <= board.height;
  return (
    insideBoard &&
    !placed.some((other) => overlaps(rect, other, CONTRIBUTION_GAP))
  );
}

/** Faixa de largura para uma contribuição com esta proporção: do lado mínimo até o limite de área. */
function widthLimits(aspect: number): { min: number; max: number } {
  const max = Math.sqrt(MAX_CONTRIBUTION_AREA * aspect);
  return {
    min: Math.min(
      max,
      Math.max(MIN_CONTRIBUTION_SIDE, MIN_CONTRIBUTION_SIDE * aspect),
    ),
    max,
  };
}

/**
 * Tamanho no quadro para uma imagem com o tamanho em pixels informado: reduzido até o limite de área, nunca ampliado,
 * para continuar nítido.
 */
export function contributionSize(width: number, height: number): Size {
  const scale = Math.min(
    1,
    Math.sqrt(MAX_CONTRIBUTION_AREA / (width * height)),
  );
  return {
    width: Math.round(width * scale),
    height: Math.round(height * scale),
  };
}

/** Toda posição livre, em uma grade, para uma contribuição deste tamanho. */
export function freeSpots(
  size: Size,
  placed: readonly Rect[],
  board: Size,
): Rect[] {
  const spots: Rect[] = [];
  for (let y = 0; y + size.height <= board.height; y += SPOT_STEP) {
    for (let x = 0; x + size.width <= board.width; x += SPOT_STEP) {
      const spot = { x, y, ...size };
      if (canPlace(spot, placed, board)) spots.push(spot);
    }
  }
  return spots;
}

export function nearestSpot(spots: readonly Rect[], to: Point): Rect | null {
  const distance = (r: Rect) =>
    Math.hypot(r.x + r.width / 2 - to.x, r.y + r.height / 2 - to.y);
  return spots.reduce<Rect | null>(
    (best, r) => (!best || distance(r) < distance(best) ? r : best),
    null,
  );
}

/**
 * Tamanho do quadro para estas contribuições: a largura mínima, alargada em passos até que ainda caiba uma contribuição
 * do maior tamanho, para que sempre haja espaço para mais uma.
 */
export function boardFor(placed: readonly Rect[]): Size {
  const rightmost = Math.max(0, ...placed.map((r) => r.x + r.width));
  let width = Math.max(
    MIN_BOARD_WIDTH,
    Math.ceil(rightmost / BOARD_GROWTH) * BOARD_GROWTH,
  );
  while (
    freeSpots(LARGEST, placed, { width, height: BOARD_HEIGHT }).length === 0
  )
    width += BOARD_GROWTH;
  return { width, height: BOARD_HEIGHT };
}

/** Move um retângulo em (dx, dy) unidades do quadro sem deixá-lo sair do quadro. */
export function moveWithin(
  rect: Rect,
  dx: number,
  dy: number,
  board: Size,
): Rect {
  return {
    ...rect,
    x: Math.round(clamp(rect.x + dx, 0, board.width - rect.width)),
    y: Math.round(clamp(rect.y + dy, 0, board.height - rect.height)),
  };
}

export type Corner = "nw" | "ne" | "sw" | "se";

/**
 * Redimensiona arrastando `corner` até `point`, mantendo a proporção e o canto oposto fixo, como uma transformação
 * proporcional em um editor de imagens. O tamanho fica dentro dos limites de contribuição e no quadro.
 */
export function resizeFromCorner(
  rect: Rect,
  corner: Corner,
  point: Point,
  board: Size,
): Rect {
  const west = corner.includes("w");
  const north = corner.includes("n");
  const anchor = {
    x: west ? rect.x + rect.width : rect.x,
    y: north ? rect.y + rect.height : rect.y,
  };
  const aspect = rect.width / rect.height;
  const wanted = Math.max(
    Math.abs(point.x - anchor.x),
    Math.abs(point.y - anchor.y) * aspect,
  );
  const limits = widthLimits(aspect);
  const roomX = west ? anchor.x : board.width - anchor.x;
  const roomY = north ? anchor.y : board.height - anchor.y;
  const max = Math.min(limits.max, roomX, roomY * aspect);
  const width = clamp(wanted, Math.min(limits.min, max), max);
  const height = width / aspect;
  return {
    x: Math.round(west ? anchor.x - width : anchor.x),
    y: Math.round(north ? anchor.y - height : anchor.y),
    width: Math.round(width),
    height: Math.round(height),
  };
}

/**
 * Para onde vai um envio aprovado. O tamanho pedido é corrigido para as proporções reais da imagem e os limites de
 * tamanho; se esse lugar colidir com uma contribuição aprovada (duas pessoas escolheram a mesma área enquanto as duas
 * estavam pendentes), ela vai para o lugar livre mais próximo, alargando o quadro se preciso.
 */
export function placeApproved(
  requested: Rect,
  image: Size,
  placed: readonly Rect[],
): { rect: Rect; moved: boolean } {
  const aspect = image.width / image.height;
  const limits = widthLimits(aspect);
  // Arredondado para baixo, para que o arredondamento nunca passe a área do limite.
  const width = Math.floor(clamp(requested.width, limits.min, limits.max));
  const size = { width, height: Math.floor(width / aspect) };
  const rect = {
    x: Math.round(requested.x),
    y: Math.round(requested.y),
    ...size,
  };
  let board = boardFor(placed);
  if (canPlace(rect, placed, board)) return { rect, moved: false };
  let spots = freeSpots(size, placed, board);
  while (spots.length === 0) {
    board = { ...board, width: board.width + BOARD_GROWTH };
    spots = freeSpots(size, placed, board);
  }
  const center = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
  return { rect: nearestSpot(spots, center)!, moved: true };
}

/**
 * Transformação do quadro para a tela: o ponto p do quadro aparece em (x + p.x * scale, y + p.y * scale) dentro da
 * viewport.
 */
export interface View {
  scale: number;
  x: number;
  y: number;
}

/** Quanto além da visão de zoom mínimo é possível aproximar. */
export const MAX_ZOOM = 6;

/** Menor zoom: o quadro ainda cobre toda a viewport, então só o quadro aparece na tela. */
export const minScale = (viewport: Size, board: Size) =>
  Math.max(viewport.width / board.width, viewport.height / board.height);

/** Mantém o zoom entre a visão de zoom mínimo e {@link MAX_ZOOM}, e as bordas do quadro fora da viewport. */
export function clampView(view: View, viewport: Size, board: Size): View {
  const min = minScale(viewport, board);
  const scale = clamp(view.scale, min, min * MAX_ZOOM);
  return {
    scale,
    x: clamp(view.x, viewport.width - board.width * scale, 0),
    y: clamp(view.y, viewport.height - board.height * scale, 0),
  };
}

/** Zoom mínimo permitido, centralizado em `focus` (um ponto do quadro), ou no início do quadro sem ele. */
export function zoomedOutView(
  viewport: Size,
  board: Size,
  focus?: Point,
): View {
  const scale = minScale(viewport, board);
  const x = focus ? viewport.width / 2 - focus.x * scale : 0;
  const y = focus ? viewport.height / 2 - focus.y * scale : 0;
  return clampView({ scale, x, y }, viewport, board);
}

/**
 * Adapta a visualização a uma viewport que mudou de tamanho, como ao entrar e sair da tela cheia: mantém o zoom relativo
 * ao mínimo e o ponto do quadro que estava no centro. Só limitar a escala deixaria o quadro aproximado ao sair da tela
 * cheia, porque o zoom mínimo da tela cheia é maior.
 */
export function resizeView(
  view: View,
  from: Size,
  to: Size,
  board: Size,
): View {
  if (from.width === 0 || from.height === 0) return clampView(view, to, board);
  const scale = (view.scale / minScale(from, board)) * minScale(to, board);
  const center = {
    x: (from.width / 2 - view.x) / view.scale,
    y: (from.height / 2 - view.y) / view.scale,
  };
  return clampView(
    {
      scale,
      x: to.width / 2 - center.x * scale,
      y: to.height / 2 - center.y * scale,
    },
    to,
    board,
  );
}

/** Aplica o zoom por `factor` mantendo parado o ponto do quadro sob `at` (pixels da viewport), dentro dos limites. */
export function zoomAt(
  view: View,
  factor: number,
  at: Point,
  viewport: Size,
  board: Size,
): View {
  const min = minScale(viewport, board);
  const scale = clamp(view.scale * factor, min, min * MAX_ZOOM);
  const k = scale / view.scale;
  return clampView(
    { scale, x: at.x - (at.x - view.x) * k, y: at.y - (at.y - view.y) * k },
    viewport,
    board,
  );
}
