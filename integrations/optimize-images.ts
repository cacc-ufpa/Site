import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";
import sharp, { type Sharp } from "sharp";

/** Maior lado mantido: cards e fotos nunca aparecem com mais de ~600 pixels CSS, então isso cobre telas de até 2,5x. */
const MAX_SIDE = 1600;

const encoders: Record<string, (image: Sharp) => Sharp> = {
  ".png": (image) => image.png({ palette: true, quality: 80, effort: 10 }),
  ".jpg": (image) => image.jpeg({ quality: 78, mozjpeg: true }),
  ".jpeg": (image) => image.jpeg({ quality: 78, mozjpeg: true }),
  ".webp": (image) => image.webp({ quality: 80 }),
};

async function listFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, {
    withFileTypes: true,
    recursive: true,
  }).catch(() => []);
  return entries
    .filter((e) => e.isFile())
    .map((e) => path.join(e.parentPath, e.name));
}

/**
 * Reduz as imagens em `public/<dir>` só na saída do build. Quem cria conteúdo adiciona fotos e cartazes direto do
 * celular ou de uma ferramenta de design, muitas vezes com vários megabytes cada; o repositório mantém esses originais
 * e todos os caminhos continuam iguais, então os arquivos de conteúdo não mudam. (A otimização de imagens do próprio
 * Astro só cobre imagens importadas de `src/`.)
 */
export function optimizeImages(dir = "images"): AstroIntegration {
  return {
    name: "cacc:optimize-images",
    hooks: {
      "astro:build:done": async ({ dir: outDir, logger }) => {
        let before = 0;
        let after = 0;
        for (const file of await listFiles(
          path.join(fileURLToPath(outDir), dir),
        )) {
          const encode = encoders[path.extname(file).toLowerCase()];
          if (!encode) continue;
          const original = await readFile(file);
          // rotate() aplica a orientação do EXIF, que a recodificação descartaria junto com o resto dos metadados.
          const image = sharp(original).rotate().resize({
            width: MAX_SIDE,
            height: MAX_SIDE,
            fit: "inside",
            withoutEnlargement: true,
          });
          const optimized = await encode(image).toBuffer();
          before += original.length;
          if (optimized.length < original.length) {
            await writeFile(file, optimized);
            after += optimized.length;
          } else {
            after += original.length;
          }
        }
        if (before > 0) {
          const mb = (bytes: number) => (bytes / 1024 / 1024).toFixed(1);
          logger.info(`Imagens em /${dir}: ${mb(before)} MB → ${mb(after)} MB`);
        }
      },
    },
  };
}
