import { describe, expect, it } from "vitest";

import { RevealShape } from "@/components/site/reveal-shape";

/** Deterministic stand-in for Math.random, cycling through a fixed sequence. */
const sequence = (...values: number[]) => {
  let i = 0;
  return () => values[i++ % values.length]!;
};
const angles = Array.from({ length: 36 }, (_, i) => (i / 36) * 2 * Math.PI);

describe("RevealShape", () => {
  it("stays between the circle shrunk and grown by its waves", () => {
    const shape = new RevealShape(sequence(0.9, 0.1, 0.7, 0.4, 0.99, 0.6));
    const minScale = 2 - shape.maxScale;

    for (const angle of angles) {
      expect(shape.scaleAt(angle)).toBeGreaterThanOrEqual(minScale);
      expect(shape.scaleAt(angle)).toBeLessThanOrEqual(shape.maxScale);
    }
  });

  it("is not a circle", () => {
    const shape = new RevealShape(sequence(0.9, 0.1, 0.7, 0.4, 0.99, 0.6));
    const scales = angles.map((angle) => shape.scaleAt(angle));

    expect(Math.max(...scales) - Math.min(...scales)).toBeGreaterThan(0.1);
  });

  it("keeps its outline when drifting by 0 and changes it when drifting by 1", () => {
    const shape = new RevealShape(
      sequence(0.9, 0.1, 0.7, 0.4, 0.99, 0.6, 0.2, 0.8),
    );
    const before = angles.map((angle) => shape.scaleAt(angle));

    shape.drift(0);
    expect(angles.map((angle) => shape.scaleAt(angle))).toEqual(before);
    shape.drift(1);
    expect(angles.map((angle) => shape.scaleAt(angle))).not.toEqual(before);
  });
});
