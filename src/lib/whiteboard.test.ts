import { describe, expect, it } from "vitest";
import {
  MARKERS,
  convertToWhiteboard,
  fitWithin,
  prepareImage,
  trimBounds,
  validateUpload,
  type Pixels,
} from "@/lib/whiteboard";

type Rgba = [number, number, number, number];

const WHITE: Rgba = [255, 255, 255, 255];
const BLACK: Rgba = [0, 0, 0, 255];

/** Square image filled with `background`, with a centered square of `ink`. */
function squareOn(size: number, inner: number, background: Rgba, ink: Rgba): Pixels {
  const data = new Uint8ClampedArray(size * size * 4);
  const start = (size - inner) / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const inside = x >= start && x < start + inner && y >= start && y < start + inner;
      data.set(inside ? ink : background, (y * size + x) * 4);
    }
  }
  return { data, width: size, height: size };
}

const pixelAt = (out: Uint8ClampedArray, size: number, x: number, y: number) =>
  Array.from(out.slice((y * size + x) * 4, (y * size + x) * 4 + 4));

const markerIndex = (name: string) => MARKERS.findIndex((m) => m.name === name);
const rgbOf = (name: string) => [...MARKERS[markerIndex(name)]!.rgb];

describe("validateUpload", () => {
  it("accepts PNG, JPG and WebP within the size limit", () => {
    expect(validateUpload({ type: "image/png", size: 1000 })).toBeNull();
    expect(validateUpload({ type: "image/jpeg", size: 1000 })).toBeNull();
    expect(validateUpload({ type: "image/webp", size: 1000 })).toBeNull();
  });

  it("rejects SVG, GIF and oversized files", () => {
    expect(validateUpload({ type: "image/svg+xml", size: 1000 })).not.toBeNull();
    expect(validateUpload({ type: "image/gif", size: 1000 })).not.toBeNull();
    expect(validateUpload({ type: "image/png", size: 9 * 1024 * 1024 })).not.toBeNull();
  });
});

describe("fitWithin", () => {
  it("scales the longest side down and keeps the aspect ratio", () => {
    expect(fitWithin(2048, 1024, 1024)).toEqual({ width: 1024, height: 512 });
  });

  it("never scales up", () => {
    expect(fitWithin(300, 200, 1024)).toEqual({ width: 300, height: 200 });
  });
});

describe("convertToWhiteboard in drawing mode", () => {
  it("drops a white background and keeps a black stroke as the black marker", () => {
    const out = convertToWhiteboard(prepareImage(squareOn(10, 4, WHITE, BLACK)), {
      mode: "drawing",
      level: 30,
      ink: "palette",
    });
    expect(pixelAt(out, 10, 0, 0)[3]).toBe(0);
    expect(pixelAt(out, 10, 5, 5)).toEqual([...rgbOf("Preto"), 255]);
  });

  it("drops an off-white paper background from a scan", () => {
    const paper: Rgba = [236, 232, 218, 255];
    const out = convertToWhiteboard(prepareImage(squareOn(10, 4, paper, BLACK)), {
      mode: "drawing",
      level: 30,
      ink: "palette",
    });
    expect(pixelAt(out, 10, 0, 0)[3]).toBe(0);
    expect(pixelAt(out, 10, 5, 5)[3]).toBe(255);
  });

  it("snaps colored ink to the closest marker", () => {
    const out = convertToWhiteboard(prepareImage(squareOn(10, 4, WHITE, [200, 30, 40, 255])), {
      mode: "drawing",
      level: 30,
      ink: "palette",
    });
    expect(pixelAt(out, 10, 5, 5)).toEqual([...rgbOf("Vermelho"), 255]);
  });

  it("paints every stroke with the chosen marker in single-color mode", () => {
    const out = convertToWhiteboard(prepareImage(squareOn(10, 4, WHITE, [200, 30, 40, 255])), {
      mode: "drawing",
      level: 30,
      ink: markerIndex("Azul"),
    });
    expect(pixelAt(out, 10, 5, 5)).toEqual([...rgbOf("Azul"), 255]);
  });

  it("keeps the background when the level is zero", () => {
    const out = convertToWhiteboard(prepareImage(squareOn(10, 4, WHITE, BLACK)), {
      mode: "drawing",
      level: 0,
      ink: "palette",
    });
    expect(pixelAt(out, 10, 0, 0)[3]).toBe(255);
  });

  it("keeps an already transparent background transparent", () => {
    const out = convertToWhiteboard(prepareImage(squareOn(10, 4, [0, 0, 0, 0], BLACK)), {
      mode: "drawing",
      level: 30,
      ink: "palette",
    });
    expect(pixelAt(out, 10, 0, 0)[3]).toBe(0);
    expect(pixelAt(out, 10, 5, 5)[3]).toBe(255);
  });
});

describe("convertToWhiteboard in outline mode", () => {
  it("draws the edges of a filled shape and leaves its inside empty", () => {
    const out = convertToWhiteboard(prepareImage(squareOn(20, 10, WHITE, BLACK)), {
      mode: "outline",
      level: 50,
      ink: "palette",
    });
    expect(pixelAt(out, 20, 5, 10)).toEqual([...rgbOf("Preto"), 255]);
    expect(pixelAt(out, 20, 10, 10)[3]).toBe(0);
    expect(pixelAt(out, 20, 1, 1)[3]).toBe(0);
  });
});

describe("trimBounds", () => {
  it("returns the box around the visible pixels", () => {
    const out = convertToWhiteboard(prepareImage(squareOn(10, 4, WHITE, BLACK)), {
      mode: "drawing",
      level: 30,
      ink: "palette",
    });
    expect(trimBounds({ data: out, width: 10, height: 10 })).toEqual({
      x: 3,
      y: 3,
      width: 4,
      height: 4,
    });
  });

  it("returns null for an empty result", () => {
    expect(trimBounds({ data: new Uint8ClampedArray(4 * 4 * 4), width: 4, height: 4 })).toBeNull();
  });
});
