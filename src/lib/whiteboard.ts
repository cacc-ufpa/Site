/** Pixels RGBA organizados como o ImageData da Canvas API, sem depender do DOM. */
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

/** Cores de marcador de quadro branco às quais toda contribuição é reduzida, para que o mural pareça um só quadro. */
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

/**
 * `drawing`: mantém o desenho, remove o fundo e ajusta as cores aos marcadores. `outline`: traça as bordas, para fotos
 * e imagens prontas.
 */
export type ConversionMode = "drawing" | "outline";

/**
 * `palette` escolhe o marcador mais próximo para cada pixel; um número pinta todos os traços com esse índice de {@link
 * MARKERS}.
 */
export type Ink = "palette" | number;

export interface ConversionOptions {
  mode: ConversionMode;
  /** 0–100. Desenho: quão agressivamente o fundo é removido. Contorno: quanto detalhe vira linha. */
  level: number;
  ink: Ink;
}

export const DEFAULT_LEVEL: Record<ConversionMode, number> = {
  drawing: 30,
  outline: 50,
};

/** Maior lado, em pixels, para o qual uma imagem enviada é reduzida antes da conversão. */
export const MAX_SIDE = 1024;
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
/** SVG fica de fora de propósito: ele pode conter scripts. */
export const ACCEPTED_UPLOAD_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

/** Mensagem de erro para mostrar ao estudante, ou null quando o arquivo pode ser convertido. */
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

/** CIELAB (D65), para que as distâncias de cor sigam o que o olho vê, e não o RGB cru. */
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

/**
 * Croma OKLab abaixo do qual um pixel parece cinza (lápis, preto com antialiasing, sombra do papel) e recebe o marcador
 * preto.
 */
const MIN_HUE_CHROMA = 0.04;
/** A luminosidade só separa marcadores de matiz parecida (marrom de laranja), então não pode pesar mais que a matiz. */
const LIGHTNESS_WEIGHT = 0.3;

const BLACK_MARKER = MARKERS.findIndex((m) => m.name === "Preto");
const HUED_MARKERS = MARKERS.flatMap((m, index) => {
  const { L, a, b } = toOklab(...m.rgb);
  return Math.hypot(a, b) < MIN_HUE_CHROMA
    ? []
    : [{ index, L, hue: Math.atan2(b, a) }];
});

/**
 * Pixels coloridos escolhem o marcador pela matiz, qualquer que seja o croma ou a luminosidade, para que tons apagados
 * e pastéis mantenham a cor em vez de virar preto. OKLab em vez de CIELAB porque a matiz em CIELAB puxa azuis para o
 * roxo, o que deixava os roxos do mascote do CACC no meio do caminho entre os marcadores azul e roxo.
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

/** Trabalho por imagem que não depende das opções, feito uma vez para que as mudanças no slider continuem rápidas. */
export interface PreparedImage {
  width: number;
  height: number;
  /** L, a, b por pixel, compostos sobre branco. */
  lab: Float32Array;
  alpha: Uint8Array;
  /** Índice em {@link MARKERS} mais próximo de cada pixel. */
  marker: Uint8Array;
  /** Cor dominante da borda, ou null quando a borda já é transparente (um PNG recortado). */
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

/** Mediana dos pixels opacos da borda: o papel de um scan ou a cor lisa do canvas de uma arte digital. */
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

/**
 * Largura, em unidades de distância de cor, da borda suave entre pixels removidos e mantidos, para que os traços não
 * fiquem serrilhados.
 */
const FEATHER = 8;
const OUTLINE_FEATHER = 12;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Resultado RGBA com fundo transparente, pronto para ser desenhado no quadro. */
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
 * Pixels parecidos com o fundo cercados por traços só são removidos quando estão bem próximos do fundo: o papel
 * aparecendo dentro de um traço fechado (dentro de um "o", de um rosto) sai, um preenchimento claro fica. Fixo em vez
 * de ligado ao nível, para que preenchimentos pastéis sobrevivam por mais agressiva que seja a remoção.
 */
const PAPER_TOLERANCE = 12;

/**
 * Só o fundo alcançável a partir da borda da imagem segue o nível, para que preenchimentos claros dentro de um contorno
 * fechado fiquem.
 */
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

/**
 * Bordas de Sobel em um canal de luminosidade levemente desfocado; o desfoque impede que ruído de foto e artefatos de
 * JPEG virem linhas.
 */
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

/** Um pixel de borda fica entre duas regiões; o lado mais escuro é o traço cuja cor a linha deve receber. */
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

/** Caixa delimitadora dos pixels visíveis, para que uma contribuição ocupe só o espaço de que precisa no mural. */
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
