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
  resizeView,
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
  it("detecta retângulos que se cruzam", () => {
    expect(overlaps(rect(0, 0), rect(50, 50))).toBe(true);
  });

  it("deixa retângulos se tocarem sem espaço", () => {
    expect(overlaps(rect(0, 0), rect(100, 0))).toBe(false);
  });

  it("considera sobrepostos retângulos mais próximos que o espaço mínimo", () => {
    expect(overlaps(rect(0, 0), rect(105, 0), 10)).toBe(true);
  });
});

describe("canPlace", () => {
  it("aceita um lugar livre dentro do quadro", () => {
    expect(canPlace(rect(500, 500), [rect(0, 0)], board)).toBe(true);
  });

  it("rejeita um lugar sobre outra contribuição ou perto demais dela", () => {
    expect(canPlace(rect(50, 50), [rect(0, 0)], board)).toBe(false);
    expect(
      canPlace(rect(100 + CONTRIBUTION_GAP - 1, 0), [rect(0, 0)], board),
    ).toBe(false);
  });

  it("rejeita um lugar que sai do quadro", () => {
    expect(canPlace(rect(board.width - 50, 0), [], board)).toBe(false);
    expect(canPlace(rect(-1, 0), [], board)).toBe(false);
  });
});

describe("contributionSize", () => {
  it("reduz imagens grandes até o limite de área, mantendo a proporção", () => {
    const size = contributionSize(1024, 512);
    expect(size.width * size.height).toBeLessThanOrEqual(MAX_CONTRIBUTION_AREA);
    expect(size.width / size.height).toBeCloseTo(2, 1);
  });

  it("nunca amplia imagens pequenas", () => {
    expect(contributionSize(200, 80)).toEqual({ width: 200, height: 80 });
  });
});

describe("lugares livres", () => {
  it("lista só os lugares onde é possível posicionar", () => {
    const placed = [rect(0, 0, 1000, 1000)];
    const spots = freeSpots({ width: 200, height: 100 }, placed, board);
    expect(spots.length).toBeGreaterThan(0);
    expect(spots.every((s) => canPlace(s, placed, board))).toBe(true);
  });

  it("encontra o lugar mais próximo de um ponto", () => {
    const spots = [rect(0, 0), rect(1000, 500), rect(2000, 1000)];
    expect(nearestSpot(spots, { x: 1080, y: 560 })).toEqual(rect(1000, 500));
    expect(nearestSpot([], { x: 0, y: 0 })).toBeNull();
  });
});

describe("boardFor", () => {
  it("mantém o tamanho mínimo enquanto há espaço", () => {
    expect(boardFor([rect(0, 0)])).toEqual({
      width: MIN_BOARD_WIDTH,
      height: BOARD_HEIGHT,
    });
  });

  it("alarga um passo quando não cabe mais uma contribuição do maior tamanho", () => {
    expect(boardFor(fullBoard()).width).toBe(MIN_BOARD_WIDTH + BOARD_GROWTH);
  });

  it("sempre vai além da contribuição mais à direita", () => {
    expect(boardFor([rect(3000, 0)]).width).toBeGreaterThanOrEqual(3100);
  });
});

describe("moveWithin", () => {
  it("move pelo deslocamento informado e para nas bordas do quadro", () => {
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

  it("mantém fixos o canto oposto e a proporção", () => {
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

  it("fica entre o lado mínimo e o limite de área", () => {
    const big = resizeFromCorner(start, "se", { x: 2300, y: 1100 }, board);
    expect(big.width * big.height).toBeLessThanOrEqual(
      MAX_CONTRIBUTION_AREA + 400,
    );
    const small = resizeFromCorner(start, "se", { x: 1001, y: 501 }, board);
    expect(Math.min(small.width, small.height)).toBeGreaterThanOrEqual(
      MIN_CONTRIBUTION_SIDE,
    );
  });

  it("fica no quadro", () => {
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

  it("mantém o lugar pedido quando ele está livre", () => {
    expect(placeApproved(rect(500, 500, 200, 100), image, [])).toEqual({
      rect: rect(500, 500, 200, 100),
      moved: false,
    });
  });

  it("corrige o tamanho para as proporções da imagem e o limite de área", () => {
    const { rect: placed } = placeApproved(rect(500, 500, 900, 100), image, []);
    expect(placed.width / placed.height).toBeCloseTo(2, 1);
    expect(placed.width * placed.height).toBeLessThanOrEqual(
      MAX_CONTRIBUTION_AREA + 400,
    );
  });

  it("vai para o lugar livre mais próximo quando outra contribuição ocupou a área antes", () => {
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

  it("alarga o quadro quando ele está cheio", () => {
    const placed = fullBoard();
    const result = placeApproved(rect(100, 100, 200, 100), image, placed);
    expect(result.moved).toBe(true);
    expect(result.rect.x + result.rect.width).toBeGreaterThan(MIN_BOARD_WIDTH);
  });
});

describe("visualização do quadro", () => {
  const viewport = { width: 1200, height: 600 };
  const wide = { width: 4800, height: BOARD_HEIGHT };

  it("começa com o menor zoom permitido, com o quadro cobrindo a viewport", () => {
    const view = zoomedOutView(viewport, board);
    expect(view).toEqual({ scale: minScale(viewport, board), x: 0, y: 0 });
    expect(board.width * view.scale).toBeGreaterThanOrEqual(viewport.width);
    expect(board.height * view.scale).toBeGreaterThanOrEqual(viewport.height);
  });

  it("ajusta à altura de um quadro alargado e pode centralizar em um ponto", () => {
    const view = zoomedOutView(viewport, wide, { x: 3000, y: 600 });
    expect(wide.height * view.scale).toBeCloseTo(viewport.height);
    expect((viewport.width / 2 - view.x) / view.scale).toBeCloseTo(3000);
  });

  it("limita o zoom entre a visão de zoom mínimo e o máximo", () => {
    const start = zoomedOutView(viewport, board);
    const min = minScale(viewport, board);
    expect(zoomAt(start, 0.5, { x: 600, y: 300 }, viewport, board).scale).toBe(
      min,
    );
    expect(zoomAt(start, 100, { x: 600, y: 300 }, viewport, board).scale).toBe(
      min * MAX_ZOOM,
    );
  });

  it("mantém parado o ponto do quadro sob o ponteiro ao aplicar zoom", () => {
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

  it("para de arrastar nas bordas do quadro", () => {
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

  describe("ao mudar o tamanho da viewport", () => {
    const portrait = { width: 390, height: 780 };
    const center = (v: View, size: typeof viewport) => ({
      x: (size.width / 2 - v.x) / v.scale,
      y: (size.height / 2 - v.y) / v.scale,
    });

    it("continua no zoom mínimo ao entrar e sair da tela cheia", () => {
      const full = resizeView(
        zoomedOutView(viewport, board),
        viewport,
        portrait,
        board,
      );
      expect(full.scale).toBeCloseTo(minScale(portrait, board));
      const back = resizeView(full, portrait, viewport, board);
      expect(back.scale).toBeCloseTo(minScale(viewport, board));
    });

    it("mantém o zoom relativo ao mínimo e o ponto do quadro no centro", () => {
      const zoomed = zoomAt(
        zoomedOutView(viewport, board),
        2,
        { x: 600, y: 300 },
        viewport,
        board,
      );
      const full = resizeView(zoomed, viewport, portrait, board);
      expect(full.scale / minScale(portrait, board)).toBeCloseTo(
        zoomed.scale / minScale(viewport, board),
      );
      expect(center(full, portrait).x).toBeCloseTo(center(zoomed, viewport).x);
      expect(center(full, portrait).y).toBeCloseTo(center(zoomed, viewport).y);
    });

    it("só limita a visualização quando a viewport estava sem tamanho", () => {
      const view = zoomedOutView(viewport, board);
      expect(
        resizeView(view, { width: 0, height: 0 }, viewport, board),
      ).toEqual(view);
    });
  });
});
