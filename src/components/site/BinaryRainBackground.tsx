import { useEffect, useRef } from "react";
import { BinaryRain } from "@/components/site/binary-rain";
import { RevealShape } from "@/components/site/reveal-shape";

const COL_PX = 18;
const ROW_PX = 20;
const FONT_PX = 14;
const STEP_MS = 70;
/** Steps run before the first paint, so the rain is already falling instead of starting from an empty screen. */
const WARMUP_STEPS = 60;
const REVEAL_RADIUS_PX = 110;
/** Time for the reveal to grow in when the pointer enters. */
const REVEAL_GROW_MS = 400;
/** Time for a fully revealed cell the pointer has left to fade out completely, leaving a trail. */
const TRAIL_FADE_MS = 1000;
/** Chance per step that a bit under the pointer flips, so the patch under a still pointer keeps changing. The trail
 * behind it is left alone, so it keeps showing the bits that were revealed there. */
const REVEAL_FLIP_CHANCE = 0.08;
/** Pointer travel that reshapes the reveal outline fully; shorter moves bend it proportionally less. */
const RESHAPE_DISTANCE_PX = 60;
/** Below this, a revealed cell counts as gone. */
const MIN_REVEAL = 0.02;

type Point = { x: number; y: number };

const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

/**
 * Falling 0s and 1s in the accent color, each drop's leading digit in the text color, filling its positioned parent
 * behind the content. The rain runs only while on screen. Moving a mouse over the parent reveals the hidden bits the
 * grid holds around the pointer, leaving a trail that fades.
 */
export function BinaryRainBackground() {
  const rainRef = useRef<HTMLCanvasElement>(null);
  const revealRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = rainRef.current;
    const revealCanvas = revealRef.current;
    const context = canvas?.getContext("2d");
    const revealContext = revealCanvas?.getContext("2d");
    const host = canvas?.parentElement;
    if (!canvas || !revealCanvas || !context || !revealContext || !host) return;
    const styles = getComputedStyle(canvas);
    const accentColor = styles.getPropertyValue("--neon").trim();
    const textColor = styles.getPropertyValue("--paper").trim();
    const font = `${FONT_PX}px ${styles.getPropertyValue("--font-mono").trim()}`;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let rain = new BinaryRain(1, 1);
    /** How revealed each cell is, from 0 to 1: set by the pointer, then fading over time into a trail. */
    let revealed = new Float32Array(1);
    let pointer: Point | null = null;
    const shape = new RevealShape();
    let hovering = false;
    /** Grows from 0 to 1 after the pointer enters, scaling the reveal radius and opacity. */
    let strength = 0;
    let frame = 0;
    let revealFrame = 0;
    let lastRevealFrame = 0;
    let lastStep = 0;

    const prepare = (target: CanvasRenderingContext2D) => {
      target.clearRect(0, 0, rain.cols * COL_PX, rain.rows * ROW_PX);
      target.font = font;
      target.textAlign = "center";
      target.textBaseline = "middle";
    };
    const drawDigit = (target: CanvasRenderingContext2D, i: number) =>
      target.fillText(
        String(rain.digits[i]),
        ((i % rain.cols) + 0.5) * COL_PX,
        (Math.floor(i / rain.cols) + 0.5) * ROW_PX,
      );

    const drawRain = () => {
      prepare(context);
      rain.brightness.forEach((value, i) => {
        if (value < 0.05) return;
        const col = i % rain.cols;
        const row = Math.floor(i / rain.cols);
        context.globalAlpha = value;
        context.fillStyle =
          row === Math.floor(rain.heads[col]!) ? textColor : accentColor;
        drawDigit(context, i);
      });
    };

    const drawReveal = () => {
      prepare(revealContext);
      revealContext.fillStyle = accentColor;
      revealed.forEach((value, i) => {
        if (value < MIN_REVEAL) return;
        revealContext.globalAlpha = value;
        drawDigit(revealContext, i);
      });
    };

    /** Calls `visit` for every cell under the pointer's reveal blob, with its distance from 0 (center) to 1 (edge). */
    const forEachCellUnderPointer = (
      visit: (col: number, row: number, distance: number) => void,
    ) => {
      const radius = REVEAL_RADIUS_PX * easeOutCubic(strength);
      if (!hovering || !pointer || radius <= 0) return;
      const { x, y } = pointer;
      const reach = radius * shape.maxScale;
      const firstCol = Math.max(0, Math.floor((x - reach) / COL_PX));
      const lastCol = Math.min(rain.cols - 1, Math.floor((x + reach) / COL_PX));
      const firstRow = Math.max(0, Math.floor((y - reach) / ROW_PX));
      const lastRow = Math.min(rain.rows - 1, Math.floor((y + reach) / ROW_PX));
      for (let row = firstRow; row <= lastRow; row++) {
        for (let col = firstCol; col <= lastCol; col++) {
          const dx = (col + 0.5) * COL_PX - x;
          const dy = (row + 0.5) * ROW_PX - y;
          const distance =
            Math.hypot(dx, dy) / (radius * shape.scaleAt(Math.atan2(dy, dx)));
          if (distance < 1) visit(col, row, distance);
        }
      }
    };

    /** Raises cells under the pointer to their reveal level; cells already brighter from the trail keep theirs. */
    const stamp = () =>
      forEachCellUnderPointer((col, row, distance) => {
        const i = row * rain.cols + col;
        revealed[i] = Math.max(revealed[i]!, (1 - distance) * strength);
      });

    /** Runs every frame while hovering or while a trail is still fading, then stops. */
    const animateReveal = (now: number) => {
      revealFrame = 0;
      const elapsed = lastRevealFrame ? now - lastRevealFrame : 0;
      lastRevealFrame = now;
      // With reduced motion, nothing grows or lingers: the reveal just follows the pointer.
      const fade = reducedMotion ? 1 : elapsed / TRAIL_FADE_MS;
      let lit = false;
      for (let i = 0; i < revealed.length; i++) {
        revealed[i] = Math.max(0, revealed[i]! - fade);
        if (revealed[i]! >= MIN_REVEAL) lit = true;
      }
      if (hovering && pointer) {
        strength = reducedMotion
          ? 1
          : Math.min(1, strength + elapsed / REVEAL_GROW_MS);
        stamp();
        lit = true;
      }
      drawReveal();
      if (lit) revealFrame = requestAnimationFrame(animateReveal);
      else lastRevealFrame = 0;
    };
    const startReveal = () => {
      if (!revealFrame) revealFrame = requestAnimationFrame(animateReveal);
    };

    const tick = (now: number) => {
      if (now - lastStep >= STEP_MS) {
        lastStep = now;
        rain.step();
        drawRain();
        forEachCellUnderPointer((col, row) => {
          if (Math.random() < REVEAL_FLIP_CHANCE) rain.flip(col, row);
        });
      }
      frame = requestAnimationFrame(tick);
    };

    const resize = () => {
      const cols = Math.ceil(canvas.clientWidth / COL_PX);
      const rows = Math.ceil(canvas.clientHeight / ROW_PX);
      if (cols === rain.cols && rows === rain.rows) return;
      rain = new BinaryRain(cols, rows);
      revealed = new Float32Array(cols * rows);
      for (let i = 0; i < WARMUP_STEPS; i++) rain.step();
      const scale = window.devicePixelRatio || 1;
      for (const [target, element] of [
        [context, canvas],
        [revealContext, revealCanvas],
      ] as const) {
        element.width = Math.round(cols * COL_PX * scale);
        element.height = Math.round(rows * ROW_PX * scale);
        target.setTransform(scale, 0, 0, scale, 0, 0);
      }
      drawRain();
      drawReveal();
    };

    // Touch has no hover: a finger only drags across while scrolling, so the reveal would just flash.
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const bounds = canvas.getBoundingClientRect();
      const next = {
        x: event.clientX - bounds.left,
        y: event.clientY - bounds.top,
      };
      if (pointer && hovering) {
        const moved = Math.hypot(next.x - pointer.x, next.y - pointer.y);
        shape.drift(Math.min(1, moved / RESHAPE_DISTANCE_PX));
      }
      pointer = next;
      hovering = true;
      startReveal();
    };
    const onPointerLeave = () => {
      hovering = false;
      // The next entry grows in again; what is already revealed fades out as a trail.
      strength = 0;
    };
    host.addEventListener("pointermove", onPointerMove);
    host.addEventListener("pointerleave", onPointerLeave);

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    // With reduced motion, the warmed-up frame stays as a still pattern; the reveal still follows the pointer.
    const visibility = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry?.isIntersecting && !reducedMotion)
        frame = requestAnimationFrame(tick);
    });
    visibility.observe(canvas);
    return () => {
      host.removeEventListener("pointermove", onPointerMove);
      host.removeEventListener("pointerleave", onPointerLeave);
      resizeObserver.disconnect();
      visibility.disconnect();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(revealFrame);
    };
  }, []);

  return (
    <>
      <canvas
        ref={rainRef}
        aria-hidden="true"
        className="binary-rain-background pointer-events-none absolute inset-0 -z-10 size-full"
      />
      <canvas
        ref={revealRef}
        aria-hidden="true"
        className="bit-reveal pointer-events-none absolute inset-0 -z-10 size-full"
      />
    </>
  );
}
