import type { Point } from "@/lib/mural-geometry";

/**
 * Lazy-brush stabilizer: the brush trails the pointer on a string of length `radius` and only moves when the pointer
 * pulls the string tight, so hand tremor smaller than the string never reaches the line. Returns the brush's new
 * position, or null while the pointer is still within reach.
 */
export function pullBrush(
  brush: Point,
  pointer: Point,
  radius: number,
): Point | null {
  const dx = pointer.x - brush.x;
  const dy = pointer.y - brush.y;
  const distance = Math.hypot(dx, dy);
  if (distance <= radius) return null;
  const pull = (distance - radius) / distance;
  return { x: brush.x + dx * pull, y: brush.y + dy * pull };
}
