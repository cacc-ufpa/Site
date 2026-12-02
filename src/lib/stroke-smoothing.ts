import type { Point } from "@/lib/mural-geometry";

/**
 * Estabilizador lazy brush: o pincel segue o ponteiro preso a uma corda de comprimento `radius` e só se move quando o
 * ponteiro estica a corda, então um tremor de mão menor que a corda nunca chega à linha. Retorna a nova posição do
 * pincel, ou null enquanto o ponteiro ainda está ao alcance.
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
