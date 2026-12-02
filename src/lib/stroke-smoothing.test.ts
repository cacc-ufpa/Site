import { describe, expect, it } from "vitest";
import type { Point } from "@/lib/mural-geometry";
import { pullBrush } from "@/lib/stroke-smoothing";

describe("pullBrush", () => {
  it("fica parado enquanto o ponteiro está dentro da corda", () => {
    expect(pullBrush({ x: 0, y: 0 }, { x: 3, y: 4 }, 5)).toBeNull();
  });

  it("segue o ponteiro, ficando um comprimento de corda atrás dele", () => {
    const brush = pullBrush({ x: 0, y: 0 }, { x: 10, y: 0 }, 4)!;
    expect(brush.x).toBeCloseTo(6);
    expect(brush.y).toBeCloseTo(0);
  });

  it("achata o tremor ao longo de um traço reto", () => {
    // Um traço horizontal de mouse com ±3 px de tremor vertical.
    const samples: Point[] = Array.from({ length: 200 }, (_, i) => ({
      x: i * 2,
      y: i % 2 ? 3 : -3,
    }));
    let brush = samples[0]!;
    const line = [brush];
    for (const sample of samples) {
      const next = pullBrush(brush, sample, 6);
      if (next) line.push((brush = next));
    }
    const maxJitter = Math.max(...line.slice(10).map((p) => Math.abs(p.y)));
    expect(maxJitter).toBeLessThan(1);
  });
});
