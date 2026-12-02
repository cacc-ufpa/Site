// Gera o banner animado do README: o mascote flutuando sobre a chuva binária, como no hero da página inicial, com o
// fundo transparente. A chuva usa a mesma simulação do site (src/scripts/binary-rain.ts), com a queda de cada coluna
// presa a um ciclo que fecha no último quadro, para que a animação repita sem emenda.
//
// O GitHub mostra o README no tema claro ou escuro, então sai uma versão para cada um. São WebP animados, não GIF: o
// GIF só tem pixels totalmente transparentes ou opacos, o que serrilharia as bordas dos dígitos e os rastros que se
// apagam.
//
//   node scripts/readme-banner.ts

import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp, { type Sharp } from "sharp";
import { BinaryRain } from "../src/scripts/binary-rain.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUT_DIR = path.join(ROOT, ".github/assets");

const WIDTH = 1000;
const HEIGHT = 320;
// Mesmas medidas, cores e ritmo de src/scripts/binary-rain-background.ts e src/styles.css.
const COL_PX = 18;
const ROW_PX = 20;
const FONT_PX = 14;
const STEP_MS = 70;

type Rgb = readonly [number, number, number];
type Theme = {
  name: string;
  /** Dígito na frente de cada gota. */
  head: Rgb;
  trail: Rgb;
  /** Opacidade da sombra do mascote, a 0,6 de `--hero-shadow` no escuro. */
  shadow: number;
};

const THEMES: Theme[] = [
  // As cores do site: `--color-paper` e `--color-accent`.
  {
    name: "dark",
    head: [0xf2, 0xf2, 0xf2],
    trail: [0xc2, 0x98, 0xf0],
    shadow: 0.6,
  },
  // O site não tem tema claro: `--color-ink` na frente e um roxo mais escuro que o destaque, que no branco quase some.
  // Sem sombra: no branco, ela vira um halo cinza em volta do contorno branco do adesivo, e o contorno escuro do
  // mascote já o separa da chuva.
  {
    name: "light",
    head: [0x12, 0x12, 0x12],
    trail: [0x84, 0x56, 0xc4],
    shadow: 0,
  },
];
const LOGO_PX = 240;
const FLOAT_PX = 10;
/** Um passo da chuva por quadro; o ciclo inteiro dura FRAMES × STEP_MS (5,6 s), perto dos 5 s da flutuação do site. */
const FRAMES = 80;
/** Voltas que uma coluna pode dar em um ciclo; com a altura do banner, mantém as velocidades perto das do site. */
const LAPS = [2, 3];
const MAX_WAIT_ROWS = 6;

const cols = Math.ceil(WIDTH / COL_PX);
const rows = Math.ceil(HEIGHT / ROW_PX);

async function glyph(digit: number): Promise<Float32Array> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${COL_PX}" height="${ROW_PX}">
    <text x="${COL_PX / 2}" y="${ROW_PX / 2}" font-family="Menlo, monospace" font-size="${FONT_PX}"
      text-anchor="middle" dominant-baseline="central" fill="#fff">${digit}</text></svg>`;
  const alpha = await sharp(Buffer.from(svg))
    .extractChannel(3)
    .raw()
    .toBuffer();
  return Float32Array.from(alpha, (value) => value / 255);
}

type Layer = { pixels: Buffer; width: number; height: number };

async function rgba(image: Sharp): Promise<Layer> {
  const { data, info } = await image
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { pixels: data, width: info.width, height: info.height };
}

/**
 * Dá aos pixels semitransparentes da borda a cor do pixel opaco mais próximo. Os do PNG do mascote são cinza-escuros,
 * como se ele tivesse sido recortado de um fundo escuro, o que no tema claro desenha uma linha fina em volta do adesivo.
 */
function bleedEdges(layer: Layer): Layer {
  const { pixels, width, height } = layer;
  const known = new Uint8Array(width * height);
  for (let p = 0; p < known.length; p++)
    known[p] = pixels[p * 4 + 3] === 255 ? 1 : 0;
  for (let changed = true; changed;) {
    changed = false;
    const filled: number[] = [];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const p = y * width + x;
        if (known[p] || pixels[p * 4 + 3] === 0) continue;
        const sum = [0, 0, 0];
        let count = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
            const q = ny * width + nx;
            if (!known[q]) continue;
            for (let c = 0; c < 3; c++) sum[c]! += pixels[q * 4 + c]!;
            count++;
          }
        }
        if (!count) continue;
        for (let c = 0; c < 3; c++) pixels[p * 4 + c] = sum[c]! / count;
        filled.push(p);
      }
    }
    for (const p of filled) known[p] = 1;
    changed = filled.length > 0;
  }
  return layer;
}

async function logoLayers(): Promise<{ logo: Layer; shadow: Layer }> {
  const source = sharp(path.join(ROOT, "public/favicon-512x512.png")).resize(
    LOGO_PX,
  );
  const logo = bleedEdges(await rgba(source.clone()));
  // `--hero-shadow`: 0 2px 24px, com folga em volta para o desfoque. A opacidade de cada tema entra ao desenhar.
  const margin = 32;
  const silhouette = Buffer.alloc(logo.pixels.length);
  for (let i = 3; i < silhouette.length; i += 4)
    silhouette[i] = logo.pixels[i]!;
  const shadow = await rgba(
    sharp(silhouette, {
      raw: { width: logo.width, height: logo.height, channels: 4 },
    })
      .extend({
        top: margin,
        bottom: margin,
        left: margin,
        right: margin,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .blur(12),
  );
  return { logo, shadow };
}

/** Pinta `color` com opacidade `alpha` por cima do pixel (o operador "over" com alfa não pré-multiplicado). */
function blend(
  pixels: Float32Array,
  x: number,
  y: number,
  color: ArrayLike<number>,
  alpha: number,
) {
  if (x < 0 || y < 0 || x >= WIDTH || y >= HEIGHT || alpha <= 0) return;
  const i = (y * WIDTH + x) * 4;
  const below = pixels[i + 3]! * (1 - alpha);
  const out = alpha + below;
  for (let c = 0; c < 3; c++)
    pixels[i + c] = (color[c]! * alpha + pixels[i + c]! * below) / out;
  pixels[i + 3] = out;
}

function drawLayer(
  pixels: Float32Array,
  layer: Layer,
  left: number,
  top: number,
  opacity = 1,
) {
  for (let y = 0; y < layer.height; y++) {
    for (let x = 0; x < layer.width; x++) {
      const i = (y * layer.width + x) * 4;
      const alpha = (layer.pixels[i + 3]! / 255) * opacity;
      blend(pixels, left + x, top + y, layer.pixels.subarray(i, i + 3), alpha);
    }
  }
}

/**
 * Cada coluna cai a uma velocidade constante escolhida para dar um número inteiro de voltas em FRAMES passos, então o
 * quadro seguinte ao último é o primeiro de novo.
 */
function cyclicRain() {
  const rain = new BinaryRain(cols, rows);
  const lanes = Array.from({ length: cols }, () => {
    const wait = 1 + Math.random() * MAX_WAIT_ROWS;
    const length = rows + wait;
    const laps = LAPS[Math.floor(Math.random() * LAPS.length)]!;
    return {
      wait,
      length,
      speed: (laps * length) / FRAMES,
      phase: Math.random() * length,
    };
  });
  const step = (t: number) => {
    lanes.forEach(({ wait, length, speed, phase }, col) => {
      rain.heads[col] = ((phase + t * speed) % length) - wait;
      rain.speeds[col] = speed;
    });
    rain.step();
  };
  return { rain, step };
}

function drawFrame(
  rain: BinaryRain,
  t: number,
  theme: Theme,
  glyphs: Float32Array[],
  { logo, shadow }: { logo: Layer; shadow: Layer },
): Promise<Buffer> {
  const pixels = new Float32Array(WIDTH * HEIGHT * 4);
  rain.brightness.forEach((value, i) => {
    if (value < 0.05) return;
    const col = i % cols;
    const row = Math.floor(i / cols);
    const color =
      row === Math.floor(rain.heads[col]!) ? theme.head : theme.trail;
    const mask = glyphs[rain.digits[i]!]!;
    for (let y = 0; y < ROW_PX; y++)
      for (let x = 0; x < COL_PX; x++)
        blend(
          pixels,
          col * COL_PX + x,
          row * ROW_PX + y,
          color,
          mask[y * COL_PX + x]! * value,
        );
  });

  // `animate-float`: sobe FLOAT_PX e volta, com ease-in-out, uma vez por ciclo.
  const lift = Math.round(
    (FLOAT_PX * (1 - Math.cos((2 * Math.PI * t) / FRAMES))) / 2,
  );
  const left = Math.round((WIDTH - logo.width) / 2);
  const top = Math.round((HEIGHT - logo.height) / 2) + 8 - lift;
  drawLayer(pixels, shadow, left - 32, top - 32 + 2, theme.shadow);
  drawLayer(pixels, logo, left, top);

  for (let i = 3; i < pixels.length; i += 4) pixels[i]! *= 255;
  return sharp(Buffer.from(Uint8ClampedArray.from(pixels)), {
    raw: { width: WIDTH, height: HEIGHT, channels: 4 },
  })
    .png()
    .toBuffer();
}

async function main() {
  const [zero, one, layers] = await Promise.all([
    glyph(0),
    glyph(1),
    logoLayers(),
  ]);
  const glyphs = [zero, one];
  const { rain, step } = cyclicRain();

  // Um ciclo inteiro de aquecimento deixa os rastros no mesmo estado em que o último quadro os deixará.
  for (let t = 0; t < FRAMES; t++) step(t);
  const firstDigits = Uint8Array.from(rain.digits);

  const frames = new Map(THEMES.map((theme) => [theme, [] as Buffer[]]));
  for (let t = 0; t < FRAMES; t++) {
    step(t);
    // Na segunda metade, os dígitos que mudaram voltam aos do primeiro quadro, como as trocas que a chuva já faz; sem
    // isso, todos os rastros trocariam de dígito de uma vez na emenda do loop.
    const settle = Math.max(0, (t - FRAMES / 2) / (FRAMES / 2 - 1));
    rain.digits.forEach((digit, i) => {
      if (digit !== firstDigits[i] && Math.random() < settle ** 2)
        rain.digits[i] = firstDigits[i]!;
    });
    for (const [theme, themeFrames] of frames)
      themeFrames.push(await drawFrame(rain, t, theme, glyphs, layers));
  }

  for (const [theme, themeFrames] of frames) {
    const output = path.join(OUTPUT_DIR, `readme-banner-${theme.name}.webp`);
    await sharp(themeFrames, { join: { animated: true } })
      .webp({ delay: STEP_MS, loop: 0, quality: 70, alphaQuality: 70 })
      .toFile(output);
    console.log(`Banner gerado em ${path.relative(ROOT, output)}`);
  }
}

await main();
