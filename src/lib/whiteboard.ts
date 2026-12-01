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

export const DEFAULT_LEVEL: Record<ConversionMode, number> = {
  drawing: 30,
  outline: 50,
};

/** Longest side, in pixels, an upload is scaled down to before conversion. */
export const MAX_SIDE = 1024;
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
/** SVG is left out on purpose: it can carry scripts. */
export const ACCEPTED_UPLOAD_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

/** Error message to show the student, or null when the file can be converted. */
export function validateUpload(file: {
  type: string;
  size: number;
}): string | null {
  if (!(ACCEPTED_UPLOAD_TYPES as readonly string[]).includes(file.type))
    return "Envie uma imagem PNG, JPG ou WebP.";
  if (file.size > MAX_UPLOAD_BYTES)
    return "A imagem passa de 8 MB. Exporte uma versão menor.";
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

const labF = (t: number) =>
  t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116;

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

const toOklab = (r: number, g: number, b: number) => {
  const R = SRGB_TO_LINEAR[Math.round(r)]!;
  const G = SRGB_TO_LINEAR[Math.round(g)]!;
  const B = SRGB_TO_LINEAR[Math.round(b)]!;
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return {
    L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
};

/** OKLab chroma below which a pixel reads as gray (pencil, anti-aliased black, paper shadow) and takes the black marker. */
const MIN_HUE_CHROMA = 0.04;
/** Lightness only separates markers of similar hue (brown from orange), so it must not outweigh the hue. */
const LIGHTNESS_WEIGHT = 0.3;

const BLACK_MARKER = MARKERS.findIndex((m) => m.name === "Preto");
const HUED_MARKERS = MARKERS.flatMap((m, index) => {
  const { L, a, b } = toOklab(...m.rgb);
  return Math.hypot(a, b) < MIN_HUE_CHROMA
    ? []
    : [{ index, L, hue: Math.atan2(b, a) }];
});

/**
 * Colored pixels pick their marker by hue, whatever their chroma or lightness, so muted and pastel tones keep their color
 * instead of collapsing into black. OKLab rather than CIELAB because CIELAB's hue bends blues toward purple, which put
 * the CACC mascot's purples halfway between the blue and purple markers.
 */
export function nearestMarker(r: number, g: number, b: number): number {
  const color = toOklab(r, g, b);
  if (Math.hypot(color.a, color.b) < MIN_HUE_CHROMA) return BLACK_MARKER;
  const hue = Math.atan2(color.b, color.a);
  let best = BLACK_MARKER;
  let bestDistance = Infinity;
  for (const marker of HUED_MARKERS) {
    const hueGap = 2 * Math.abs(Math.sin((hue - marker.hue) / 2));
    const distance = Math.hypot(
      hueGap,
      LIGHTNESS_WEIGHT * (color.L - marker.L),
    );
    if (distance < bestDistance) {
      bestDistance = distance;
      best = marker.index;
    }
  }
  return best;
}

/** Per-image work that doesn't depend on the options, done once so slider changes stay fast. */
export interface PreparedImage {
  width: number;
  height: number;
  /** L, a, b per pixel, composited over white. */
  lab: Float32Array;
  alpha: Uint8Array;
  /** Index into {@link MARKERS} closest to each pixel. */
  marker: Uint8Array;
  /** Dominant border color, or null when the border is already transparent (a cut-out PNG). */
  background: Lab | null;
}

export function prepareImage({ data, width, height }: Pixels): PreparedImage {
  const count = width * height;
  const lab = new Float32Array(count * 3);
  const alpha = new Uint8Array(count);
  const marker = new Uint8Array(count);
  for (let i = 0; i < count; i++) {
    const a = data[i * 4 + 3]!;
    const k = a / 255;
    const over = 255 * (1 - k);
    const rgb = [
      data[i * 4]! * k + over,
      data[i * 4 + 1]! * k + over,
      data[i * 4 + 2]! * k + over,
    ] as const;
    const [L, la, lb] = rgbToLab(...rgb);
    lab[i * 3] = L;
    lab[i * 3 + 1] = la;
    lab[i * 3 + 2] = lb;
    alpha[i] = a;
    marker[i] = nearestMarker(...rgb);
  }
  return {
    width,
    height,
    lab,
    alpha,
    marker,
    background: estimateBackground(lab, alpha, width, height),
  };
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
  for (let y = 1; y < height - 1; y++)
    border.push(y * width, y * width + width - 1);
  const opaque = border.filter((i) => alpha[i]! >= 128);
  if (opaque.length < border.length / 2) return null;
  const median = (channel: number) => {
    const values = opaque
      .map((i) => lab[i * 3 + channel]!)
      .sort((p, q) => p - q);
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
    mode === "drawing"
      ? drawingCoverage(image, level)
      : outlineCoverage(image, level);
  const out = new Uint8ClampedArray(image.width * image.height * 4);
  for (let i = 0; i < coverage.length; i++) {
    if (coverage[i] === 0) continue;
    const source = mode === "outline" ? darkestNeighbor(image, i) : i;
    const marker = ink === "palette" ? image.marker[source]! : ink;
    const [r, g, b] = MARKERS[marker]!.rgb;
    out.set([r, g, b, Math.round(coverage[i]! * 255)], i * 4);
  }
  return out;
}

/**
 * Background-like pixels enclosed by strokes are only removed this close to the background: paper showing through a
 * closed stroke (inside an "o", a face) goes, a light fill stays. Fixed rather than tied to the level so pastel fills
 * survive however aggressive the removal is.
 */
const PAPER_TOLERANCE = 12;

/** Only background reachable from the image border follows the level, so light fills inside a closed outline stay. */
function drawingCoverage(
  { lab, alpha, background, width, height }: PreparedImage,
  level: number,
): Float32Array {
  const count = alpha.length;
  const coverage = Float32Array.from(alpha, (a) => a / 255);
  if (!background || level === 0) return coverage;
  const distance = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    distance[i] = Math.hypot(
      lab[i * 3]! - background[0],
      lab[i * 3 + 1]! - background[1],
      lab[i * 3 + 2]! - background[2],
    );
  }
  const threshold = level * 0.6;
  const enclosedThreshold = Math.min(threshold, PAPER_TOLERANCE);
  const isBackgroundLike = (i: number) => distance[i]! < threshold + FEATHER;
  const removal = (i: number, from: number) =>
    clamp01((distance[i]! - from) / FEATHER) * coverage[i]!;

  const reached = new Uint8Array(count);
  const stack = new Int32Array(count);
  let top = 0;
  const visit = (i: number) => {
    if (reached[i] || !isBackgroundLike(i)) return;
    reached[i] = 1;
    stack[top++] = i;
  };
  for (let x = 0; x < width; x++) {
    visit(x);
    visit((height - 1) * width + x);
  }
  for (let y = 1; y < height - 1; y++) {
    visit(y * width);
    visit(y * width + width - 1);
  }
  while (top > 0) {
    const i = stack[--top]!;
    const x = i % width;
    if (x > 0) visit(i - 1);
    if (x < width - 1) visit(i + 1);
    if (i >= width) visit(i - width);
    if (i < count - width) visit(i + width);
  }
  for (let i = 0; i < count; i++)
    coverage[i] = removal(i, reached[i] ? threshold : enclosedThreshold);
  return coverage;
}

/** Sobel edges on a slightly blurred lightness channel; the blur keeps photo noise and JPEG artifacts from becoming lines. */
function outlineCoverage(
  { lab, width, height }: PreparedImage,
  level: number,
): Float32Array {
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
      const at = (dx: number, dy: number) =>
        blurred[(y + dy) * width + x + dx]!;
      const gx =
        at(1, -1) +
        2 * at(1, 0) +
        at(1, 1) -
        at(-1, -1) -
        2 * at(-1, 0) -
        at(-1, 1);
      const gy =
        at(-1, 1) +
        2 * at(0, 1) +
        at(1, 1) -
        at(-1, -1) -
        2 * at(0, -1) -
        at(1, -1);
      coverage[y * width + x] = clamp01(
        (Math.hypot(gx, gy) - threshold) / OUTLINE_FEATHER,
      );
    }
  }
  return coverage;
}

/** An edge pixel sits between two regions; the darker side is the stroke whose color the line should take. */
function darkestNeighbor(
  { lab, width, height }: PreparedImage,
  index: number,
): number {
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
  return maxX < 0
    ? null
    : { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}
