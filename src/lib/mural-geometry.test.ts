import { describe, expect, it } from "vitest";
import {
  BOARD_GROWTH,
  BOARD_HEIGHT,
  CONTRIBUTION_GAP,
  MAX_CONTRIBUTION_AREA,
  MAX_ZOOM,
  MIN_BOARD_WIDTH,
  MIN_CONTRIBUTION_SIDE,
  boardFor,
  canPlace,
  clampView,
  contributionSize,
  freeSpots,
  minScale,
  moveWithin,
  nearestSpot,
  overlaps,
  placeApproved,
  resizeFromCorner,
  zoomAt,
  zoomedOutView,
  type View,
} from "@/lib/mural-geometry";

const rect = (x: number, y: number, width = 100, height = 100) => ({
  x,
  y,
  width,
  height,
});
const board = { width: MIN_BOARD_WIDTH, height: BOARD_HEIGHT };

/** Preenche todo o quadro mínimo com contribuições de 300×300, sem deixar lugar livre. */
const fullBoard = () => {
  const tiles = [];
  for (let y = 0; y < BOARD_HEIGHT; y += 300) {
    for (let x = 0; x < MIN_BOARD_WIDTH; x += 300)
      tiles.push(rect(x, y, 290, 290));
  }
  return tiles;
};

describe("overlaps", () => {
  it("detects intersecting rectangles", () => {
    expect(overlaps(rect(0, 0), rect(50, 50))).toBe(true);
  });

  it("lets rectangles touch without a gap", () => {
    expect(overlaps(rect(0, 0), rect(100, 0))).toBe(false);
  });

  it("treats rectangles closer than the gap as overlapping", () => {
    expect(overlaps(rect(0, 0), rect(105, 0), 10)).toBe(true);
  });
});

describe("canPlace", () => {
  it("accepts a free spot inside the board", () => {
    expect(canPlace(rect(500, 500), [rect(0, 0)], board)).toBe(true);
  });

  it("rejects a spot over or too close to another contribution", () => {
    expect(canPlace(rect(50, 50), [rect(0, 0)], board)).toBe(false);
    expect(
      canPlace(rect(100 + CONTRIBUTION_GAP - 1, 0), [rect(0, 0)], board),
    ).toBe(false);
  });

  it("rejects a spot that leaves the board", () => {
    expect(canPlace(rect(board.width - 50, 0), [], board)).toBe(false);
    expect(canPlace(rect(-1, 0), [], board)).toBe(false);
  });
});

describe("contributionSize", () => {
  it("scales large images down to the area limit, keeping the aspect ratio", () => {
    const size = contributionSize(1024, 512);
    expect(size.width * size.height).toBeLessThanOrEqual(MAX_CONTRIBUTION_AREA);
    expect(size.width / size.height).toBeCloseTo(2, 1);
  });

  it("never scales small images up", () => {
    expect(contributionSize(200, 80)).toEqual({ width: 200, height: 80 });
  });
});

describe("free spots", () => {
  it("lists only spots that can be placed", () => {
    const placed = [rect(0, 0, 1000, 1000)];
    const spots = freeSpots({ width: 200, height: 100 }, placed, board);
    expect(spots.length).toBeGreaterThan(0);
    expect(spots.every((s) => canPlace(s, placed, board))).toBe(true);
  });

  it("finds the spot nearest to a point", () => {
    const spots = [rect(0, 0), rect(1000, 500), rect(2000, 1000)];
    expect(nearestSpot(spots, { x: 1080, y: 560 })).toEqual(rect(1000, 500));
    expect(nearestSpot([], { x: 0, y: 0 })).toBeNull();
  });
});

describe("boardFor", () => {
  it("keeps the minimum size while there is room", () => {
    expect(boardFor([rect(0, 0)])).toEqual({
      width: MIN_BOARD_WIDTH,
      height: BOARD_HEIGHT,
    });
  });

  it("widens by a growth step once no largest-size contribution fits", () => {
    expect(boardFor(fullBoard()).width).toBe(MIN_BOARD_WIDTH + BOARD_GROWTH);
  });

  it("always reaches past the rightmost contribution", () => {
    expect(boardFor([rect(3000, 0)]).width).toBeGreaterThanOrEqual(3100);
  });
});

describe("moveWithin", () => {
  it("moves by the given offset and stops at the board edges", () => {
    expect(moveWithin(rect(100, 100), 50, -20, board)).toMatchObject({
      x: 150,
      y: 80,
    });
    expect(moveWithin(rect(100, 100), -500, 5000, board)).toMatchObject({
      x: 0,
      y: BOARD_HEIGHT - 100,
    });
  });
});

describe("resizeFromCorner", () => {
  const start = rect(1000, 500, 200, 100);

  it("keeps the opposite corner fixed and the aspect ratio", () => {
    expect(
      resizeFromCorner(start, "se", { x: 1240, y: 520 }, board),
    ).toMatchObject({
      x: 1000,
      y: 500,
      width: 240,
      height: 120,
    });
    const fromNw = resizeFromCorner(start, "nw", { x: 960, y: 480 }, board);
    expect(fromNw.x + fromNw.width).toBe(1200);
    expect(fromNw.y + fromNw.height).toBe(600);
  });

  it("stays between the minimum side and the area limit", () => {
    const big = resizeFromCorner(start, "se", { x: 2300, y: 1100 }, board);
    expect(big.width * big.height).toBeLessThanOrEqual(
      MAX_CONTRIBUTION_AREA + 400,
    );
    const small = resizeFromCorner(start, "se", { x: 1001, y: 501 }, board);
    expect(Math.min(small.width, small.height)).toBeGreaterThanOrEqual(
      MIN_CONTRIBUTION_SIDE,
    );
  });

  it("stays on the board", () => {
    const resized = resizeFromCorner(
      rect(board.width - 120, 10),
      "ne",
      { x: 5000, y: -5000 },
      board,
    );
    expect(resized.x + resized.width).toBeLessThanOrEqual(board.width);
    expect(resized.y).toBeGreaterThanOrEqual(0);
  });
});

describe("placeApproved", () => {
  const image = { width: 400, height: 200 };

  it("keeps the requested spot when it is free", () => {
    expect(placeApproved(rect(500, 500, 200, 100), image, [])).toEqual({
      rect: rect(500, 500, 200, 100),
      moved: false,
    });
  });

  it("corrects the size to the image proportions and the area limit", () => {
    const { rect: placed } = placeApproved(rect(500, 500, 900, 100), image, []);
    expect(placed.width / placed.height).toBeCloseTo(2, 1);
    expect(placed.width * placed.height).toBeLessThanOrEqual(
      MAX_CONTRIBUTION_AREA + 400,
    );
  });

  it("moves to the nearest free spot when another contribution took the area first", () => {
    const first = rect(500, 500, 200, 100);
    const { rect: placed, moved } = placeApproved(
      rect(520, 510, 200, 100),
      image,
      [first],
    );
    expect(moved).toBe(true);
    expect(canPlace(placed, [first], boardFor([first]))).toBe(true);
    expect(Math.hypot(placed.x - 520, placed.y - 510)).toBeLessThan(250);
  });

  it("widens the board when it is full", () => {
    const placed = fullBoard();
    const result = placeApproved(rect(100, 100, 200, 100), image, placed);
    expect(result.moved).toBe(true);
    expect(result.rect.x + result.rect.width).toBeGreaterThan(MIN_BOARD_WIDTH);
  });
});

describe("board view", () => {
  const viewport = { width: 1200, height: 600 };
  const wide = { width: 4800, height: BOARD_HEIGHT };

  it("starts zoomed out as far as allowed, with the board covering the viewport", () => {
    const view = zoomedOutView(viewport, board);
    expect(view).toEqual({ scale: minScale(viewport, board), x: 0, y: 0 });
    expect(board.width * view.scale).toBeGreaterThanOrEqual(viewport.width);
    expect(board.height * view.scale).toBeGreaterThanOrEqual(viewport.height);
  });

  it("fits the height of a widened board and can center on a point", () => {
    const view = zoomedOutView(viewport, wide, { x: 3000, y: 600 });
    expect(wide.height * view.scale).toBeCloseTo(viewport.height);
    expect((viewport.width / 2 - view.x) / view.scale).toBeCloseTo(3000);
  });

  it("limits zoom between the zoomed-out view and the maximum", () => {
    const start = zoomedOutView(viewport, board);
    const min = minScale(viewport, board);
    expect(zoomAt(start, 0.5, { x: 600, y: 300 }, viewport, board).scale).toBe(
      min,
    );
    expect(zoomAt(start, 100, { x: 600, y: 300 }, viewport, board).scale).toBe(
      min * MAX_ZOOM,
    );
  });

  it("keeps the board point under the pointer still while zooming", () => {
    const at = { x: 300, y: 200 };
    const before = zoomedOutView(viewport, board);
    const after = zoomAt(before, 2, at, viewport, board);
    const boardPoint = (v: View) => ({
      x: (at.x - v.x) / v.scale,
      y: (at.y - v.y) / v.scale,
    });
    expect(boardPoint(after).x).toBeCloseTo(boardPoint(before).x);
    expect(boardPoint(after).y).toBeCloseTo(boardPoint(before).y);
  });

  it("stops panning at the board edges", () => {
    const zoomed = zoomAt(
      zoomedOutView(viewport, board),
      2,
      { x: 600, y: 300 },
      viewport,
      board,
    );
    expect(
      clampView({ ...zoomed, x: 500, y: 500 }, viewport, board),
    ).toMatchObject({ x: 0, y: 0 });
    const farEnd = clampView({ ...zoomed, x: -1e6, y: -1e6 }, viewport, board);
    expect(farEnd.x).toBeCloseTo(viewport.width - board.width * zoomed.scale);
    expect(farEnd.y).toBeCloseTo(viewport.height - board.height * zoomed.scale);
  });
});
