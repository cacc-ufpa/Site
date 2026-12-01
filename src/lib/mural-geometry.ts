// Pure board geometry, with no imports: the site, the tests and the approval script (plain Node) all run it, so a
// contribution is validated by the same rules wherever it is placed.

export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface Rect extends Point, Size {}

/** The board keeps this height and grows sideways, because a vertical drag on a phone scrolls the page. */
export const BOARD_HEIGHT = 1200;
export const MIN_BOARD_WIDTH = 2400;
/** Width added each time the board fills up. */
export const BOARD_GROWTH = 600;
/** Proportion of the visible window; constant, so the section keeps its height as the board grows. */
export const VIEWPORT_ASPECT = MIN_BOARD_WIDTH / BOARD_HEIGHT;

/** Largest area a contribution may take, so nobody covers the board with one big image. */
export const MAX_CONTRIBUTION_AREA = 320 * 320;
/** Smallest side a contribution can have, so it stays visible on the zoomed-out view. */
export const MIN_CONTRIBUTION_SIDE = 40;
/** Empty space kept around each contribution, so neighbors never touch. */
export const CONTRIBUTION_GAP = 12;
/** Grid, in board units, on which free spots are searched. */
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

/** Width range for a contribution of this aspect ratio: the minimum side up to the area limit. */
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

/** Size on the board for an image of the given pixel size: scaled down to the area limit, never up, so it stays sharp. */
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

/** Every free position, on a grid, for a contribution of this size. */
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
 * Board size for these contributions: the minimum width, widened in steps until a largest-size contribution still
 * fits, so there is always room for one more.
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

/** Moves a rectangle by (dx, dy) board units without letting it leave the board. */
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
 * Resizes by dragging `corner` to `point`, keeping the aspect ratio and the opposite corner fixed, like a
 * proportional transform in an image editor. The size stays within the contribution limits and on the board.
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
 * Where an approved submission goes. The requested size is corrected to the image's real proportions and the size
 * limits; if that spot collides with an approved contribution (two people picked the same area while both were
 * pending), it moves to the nearest free spot, widening the board if needed.
 */
export function placeApproved(
  requested: Rect,
  image: Size,
  placed: readonly Rect[],
): { rect: Rect; moved: boolean } {
  const aspect = image.width / image.height;
  const limits = widthLimits(aspect);
  // Rounded down, so rounding never pushes the area past the limit.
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

/** Board-to-screen transform: board point p shows at (x + p.x * scale, y + p.y * scale) inside the viewport. */
export interface View {
  scale: number;
  x: number;
  y: number;
}

/** How far past the zoomed-out view one can zoom in. */
export const MAX_ZOOM = 6;

/** Smallest zoom: the board still covers the whole viewport, so only board is ever on screen. */
export const minScale = (viewport: Size, board: Size) =>
  Math.max(viewport.width / board.width, viewport.height / board.height);

/** Keeps the zoom between the zoomed-out view and {@link MAX_ZOOM}, and the board edges outside the viewport. */
export function clampView(view: View, viewport: Size, board: Size): View {
  const min = minScale(viewport, board);
  const scale = clamp(view.scale, min, min * MAX_ZOOM);
  return {
    scale,
    x: clamp(view.x, viewport.width - board.width * scale, 0),
    y: clamp(view.y, viewport.height - board.height * scale, 0),
  };
}

/** Zoomed out as far as allowed, centered on `focus` (a board point), or at the board's start without one. */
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

/** Zooms by `factor` keeping the board point under `at` (viewport pixels) still, within the limits. */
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
