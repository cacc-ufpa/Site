/** RGBA pixels laid out like the Canvas API's ImageData, without depending on the DOM. */
export interface Pixels {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

type Lab = [number, number, number];

export interface Marker {
  name: string;
  rgb: readonly [number, number, number];
}

/** Whiteboard marker colors every contribution is reduced to, so the mural reads as one board. */
export const MARKERS: readonly Marker[] = [
  { name: "Preto", rgb: [31, 31, 36] },
  { name: "Azul", rgb: [30, 91, 214] },
  { name: "Vermelho", rgb: [217, 54, 54] },
  { name: "Verde", rgb: [31, 157, 85] },
  { name: "Laranja", rgb: [240, 138, 36] },
  { name: "Roxo", rgb: [123, 63, 196] },
  { name: "Rosa", rgb: [224, 86, 155] },
  { name: "Marrom", rgb: [138, 90, 43] },
];

export const markerColor = (marker: Marker) => `rgb(${marker.rgb.join(" ")})`;

/** `drawing`: keep the artwork, drop its background and snap colors to markers. `outline`: trace edges, for photos and ready-made images. */
export type ConversionMode = "drawing" | "outline";

/** `palette` picks the closest marker per pixel; a number paints every stroke with that index of {@link MARKERS}. */
export type Ink = "palette" | number;

export interface ConversionOptions {
  mode: ConversionMode;
  /** 0–100. Drawing: how aggressively the background is removed. Outline: how much detail becomes a line. */
  level: number;
  ink: Ink;
}

export const DEFAULT_LEVEL: Record<ConversionMode, number> = { drawing: 30, outline: 50 };

/** Longest side, in pixels, an upload is scaled down to before conversion. */
export const MAX_SIDE = 1024;
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
/** SVG is left out on purpose: it can carry scripts. */
export const ACCEPTED_UPLOAD_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;

/** Error message to show the student, or null when the file can be converted. */
export function validateUpload(file: { type: string; size: number }): string | null {
  if (!(ACCEPTED_UPLOAD_TYPES as readonly string[]).includes(file.type))
    return "Envie uma imagem PNG, JPG ou WebP.";
  if (file.size > MAX_UPLOAD_BYTES) return "A imagem passa de 8 MB. Exporte uma versão menor.";
  return null;
}

export function fitWithin(
  width: number,
  height: number,
  maxSide: number,
): { width: number; height: number } {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

const SRGB_TO_LINEAR = Float32Array.from({ length: 256 }, (_, i) => {
  const c = i / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});

const labF = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);

/** CIELAB (D65), so color distances follow what the eye sees rather than raw RGB. */
export function rgbToLab(r: number, g: number, b: number): Lab {
  const R = SRGB_TO_LINEAR[Math.round(r)]!;
  const G = SRGB_TO_LINEAR[Math.round(g)]!;
  const B = SRGB_TO_LINEAR[Math.round(b)]!;
  const fx = labF((0.4124564 * R + 0.3575761 * G + 0.1804375 * B) / 0.95047);
  const fy = labF(0.2126729 * R + 0.7151522 * G + 0.072175 * B);
  const fz = labF((0.0193339 * R + 0.119192 * G + 0.9503041 * B) / 1.08883);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

const MARKERS_LAB = MARKERS.map((m) => rgbToLab(...m.rgb));

/**
 * Lightness counts half: anti-aliased and shaded pixels are lighter versions of their stroke, and should snap to the
 * stroke's hue (a gray edge of a black line stays black instead of turning brown).
 */
function nearestMarker(L: number, a: number, b: number): number {
  let best = 0;
  let bestDistance = Infinity;
  MARKERS_LAB.forEach(([mL, ma, mb], i) => {
    const distance = (0.5 * (L - mL)) ** 2 + (a - ma) ** 2 + (b - mb) ** 2;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = i;
    }
  });
  return best;
}

/** Per-image work that doesn't depend on the options, done once so slider changes stay fast. */
export interface PreparedImage {
  width: number;
  height: number;
  /** L, a, b per pixel, composited over white. */
  lab: Float32Array;
  alpha: Uint8Array;
  /** Dominant border color, or null when the border is already transparent (a cut-out PNG). */
  background: Lab | null;
}

export function prepareImage({ data, width, height }: Pixels): PreparedImage {
  const count = width * height;
  const lab = new Float32Array(count * 3);
  const alpha = new Uint8Array(count);
  for (let i = 0; i < count; i++) {
    const a = data[i * 4 + 3]!;
    const k = a / 255;
    const over = 255 * (1 - k);
    const [L, la, lb] = rgbToLab(
      data[i * 4]! * k + over,
      data[i * 4 + 1]! * k + over,
      data[i * 4 + 2]! * k + over,
    );
    lab[i * 3] = L;
    lab[i * 3 + 1] = la;
    lab[i * 3 + 2] = lb;
    alpha[i] = a;
  }
  return { width, height, lab, alpha, background: estimateBackground(lab, alpha, width, height) };
}

/** Median of the opaque border pixels: paper of a scan, or the flat canvas color of digital art. */
function estimateBackground(
  lab: Float32Array,
  alpha: Uint8Array,
  width: number,
  height: number,
): Lab | null {
  const border: number[] = [];
  for (let x = 0; x < width; x++) border.push(x, (height - 1) * width + x);
  for (let y = 1; y < height - 1; y++) border.push(y * width, y * width + width - 1);
  const opaque = border.filter((i) => alpha[i]! >= 128);
  if (opaque.length < border.length / 2) return null;
  const median = (channel: number) => {
    const values = opaque.map((i) => lab[i * 3 + channel]!).sort((p, q) => p - q);
    return values[values.length >> 1]!;
  };
  return [median(0), median(1), median(2)];
}

/** Width, in color-distance units, of the soft edge between removed and kept pixels, so strokes don't look jagged. */
const FEATHER = 8;
const OUTLINE_FEATHER = 12;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** RGBA result with a transparent background, ready to be drawn on the board. */
export function convertToWhiteboard(
  image: PreparedImage,
  { mode, level, ink }: ConversionOptions,
): Uint8ClampedArray<ArrayBuffer> {
  const coverage =
    mode === "drawing" ? drawingCoverage(image, level) : outlineCoverage(image, level);
  const out = new Uint8ClampedArray(image.width * image.height * 4);
  for (let i = 0; i < coverage.length; i++) {
    if (coverage[i] === 0) continue;
    const source = mode === "outline" ? darkestNeighbor(image, i) : i;
    const marker =
      ink === "palette"
        ? nearestMarker(
            image.lab[source * 3]!,
            image.lab[source * 3 + 1]!,
            image.lab[source * 3 + 2]!,
          )
        : ink;
    const [r, g, b] = MARKERS[marker]!.rgb;
    out.set([r, g, b, Math.round(coverage[i]! * 255)], i * 4);
  }
  return out;
}

function drawingCoverage({ lab, alpha, background }: PreparedImage, level: number): Float32Array {
  const coverage = new Float32Array(alpha.length);
  const threshold = level * 0.6;
  for (let i = 0; i < alpha.length; i++) {
    const opacity = alpha[i]! / 255;
    if (!background || level === 0) {
      coverage[i] = opacity;
      continue;
    }
    const distance = Math.hypot(
      lab[i * 3]! - background[0],
      lab[i * 3 + 1]! - background[1],
      lab[i * 3 + 2]! - background[2],
    );
    coverage[i] = clamp01((distance - threshold) / FEATHER) * opacity;
  }
  return coverage;
}

/** Sobel edges on a slightly blurred lightness channel; the blur keeps photo noise and JPEG artifacts from becoming lines. */
function outlineCoverage({ lab, width, height }: PreparedImage, level: number): Float32Array {
  const blurred = new Float32Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let sum = 0;
      let n = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          sum += lab[(ny * width + nx) * 3]!;
          n++;
        }
      }
      blurred[y * width + x] = sum / n;
    }
  }
  const coverage = new Float32Array(width * height);
  const threshold = 8 + (100 - level) * 0.9;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const at = (dx: number, dy: number) => blurred[(y + dy) * width + x + dx]!;
      const gx = at(1, -1) + 2 * at(1, 0) + at(1, 1) - at(-1, -1) - 2 * at(-1, 0) - at(-1, 1);
      const gy = at(-1, 1) + 2 * at(0, 1) + at(1, 1) - at(-1, -1) - 2 * at(0, -1) - at(1, -1);
      coverage[y * width + x] = clamp01((Math.hypot(gx, gy) - threshold) / OUTLINE_FEATHER);
    }
  }
  return coverage;
}

/** An edge pixel sits between two regions; the darker side is the stroke whose color the line should take. */
function darkestNeighbor({ lab, width, height }: PreparedImage, index: number): number {
  const x = index % width;
  const y = Math.floor(index / width);
  let darkest = index;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const neighbor = ny * width + nx;
      if (lab[neighbor * 3]! < lab[darkest * 3]!) darkest = neighbor;
    }
  }
  return darkest;
}

/** Bounding box of the visible pixels, so a contribution takes only the room it needs on the mural. */
export function trimBounds({
  data,
  width,
  height,
}: Pixels): { x: number; y: number; width: number; height: number } | null {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] === 0) continue;
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
  }
  return maxX < 0 ? null : { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}
