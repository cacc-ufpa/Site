import type { PointerEvent } from "react";

/** Feeds the pointer position to the `card-spotlight` glow. */
export function followPointer(event: PointerEvent<HTMLElement>) {
  const card = event.currentTarget;
  const { left, top } = card.getBoundingClientRect();
  card.style.setProperty("--spot-x", `${event.clientX - left}px`);
  card.style.setProperty("--spot-y", `${event.clientY - top}px`);
}
