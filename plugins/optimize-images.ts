import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp, { type Sharp } from "sharp";
import type { Plugin, ResolvedConfig } from "vite";

/** Longest side kept: cards and photos never show wider than ~600 CSS pixels, so this covers screens up to 2.5x. */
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
 * Shrinks the images under `public/<dir>` in the build output only. Content authors add photos and posters straight
 * from a phone or a design tool, often several megabytes each; the repo keeps those originals and every path stays the
 * same, so content files need no change.
 */
export function optimizeImages(dir = "images"): Plugin {
  let config: ResolvedConfig;
  return {
    name: "cacc:optimize-images",
    apply: "build",
    configResolved(resolved) {
      config = resolved;
    },
    // Nitro copies public/ into the client output after the client build is written, so only the post buildApp hook,
    // which runs once every environment is built, sees the images.
    buildApp: {
      order: "post",
      async handler() {
        const clientOutDir =
          config.environments["client"]?.build.outDir ?? config.build.outDir;
        let before = 0;
        let after = 0;
        for (const file of await listFiles(
          path.resolve(config.root, clientOutDir, dir),
        )) {
          const encode = encoders[path.extname(file).toLowerCase()];
          if (!encode) continue;
          const original = await readFile(file);
          // rotate() bakes in the EXIF orientation, which re-encoding would otherwise drop with the rest of the metadata.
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
          config.logger.info(
            `Images in /${dir}: ${mb(before)} MB → ${mb(after)} MB`,
          );
        }
      },
    },
  };
}
