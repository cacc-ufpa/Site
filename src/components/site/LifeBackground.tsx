import { useEffect, useRef } from "react";
import { Life } from "@/components/site/life";

const CELL_PX = 16;
/** Drawn square inside each cell; the rest is the gap that makes the grid read as pixels. */
const DOT_PX = 13;
const STEP_MS = 120;
const DENSITY = 0.22;
/** Below this share of live cells, or after this many steps without change, a glider is dropped in to stir it up. */
const MIN_POPULATION = 0.04;
const MAX_QUIET_STEPS = 10;

/**
 * Conway's Game of Life in the accent color, filling its positioned parent behind the content. It runs only while on
 * screen.
 */
export function LifeBackground() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const color = getComputedStyle(canvas).getPropertyValue("--neon").trim();
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let life = new Life(1, 1);
    let frame = 0;
    let lastStep = 0;

    const draw = () => {
      context.clearRect(0, 0, life.cols * CELL_PX, life.rows * CELL_PX);
      context.fillStyle = color;
      const inset = (CELL_PX - DOT_PX) / 2;
      life.brightness.forEach((value, i) => {
        if (value < 0.05) return;
        context.globalAlpha = value;
        context.fillRect(
          (i % life.cols) * CELL_PX + inset,
          Math.floor(i / life.cols) * CELL_PX + inset,
          DOT_PX,
          DOT_PX,
        );
      });
    };

    const stirIfSettled = () => {
      if (
        life.population >= life.cols * life.rows * MIN_POPULATION &&
        life.quietSteps < MAX_QUIET_STEPS
      )
        return;
      const random = (max: number) => Math.floor(Math.random() * max);
      life.addGlider(
        random(life.cols),
        random(life.rows),
        Math.random() < 0.5,
        Math.random() < 0.5,
      );
    };

    const tick = (now: number) => {
      if (now - lastStep >= STEP_MS) {
        lastStep = now;
        life.step();
        stirIfSettled();
        draw();
      }
      frame = requestAnimationFrame(tick);
    };

    const resize = () => {
      const cols = Math.ceil(canvas.clientWidth / CELL_PX);
      const rows = Math.ceil(canvas.clientHeight / CELL_PX);
      if (cols === life.cols && rows === life.rows) return;
      life = new Life(cols, rows);
      life.randomize(DENSITY);
      const scale = window.devicePixelRatio || 1;
      canvas.width = Math.round(cols * CELL_PX * scale);
      canvas.height = Math.round(rows * CELL_PX * scale);
      context.setTransform(scale, 0, 0, scale, 0, 0);
      draw();
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    // With reduced motion, the first random generation stays as a still pattern.
    const visibility = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry?.isIntersecting && !reducedMotion)
        frame = requestAnimationFrame(tick);
    });
    visibility.observe(canvas);
    return () => {
      resizeObserver.disconnect();
      visibility.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="life-background pointer-events-none absolute inset-0 -z-10 size-full"
    />
  );
}
