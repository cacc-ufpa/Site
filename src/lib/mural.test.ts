import { describe, expect, it } from "vitest";
import { BOARD, contributions } from "@/lib/mural";
import { canPlace } from "@/lib/mural-geometry";

describe("approved contributions", () => {
  it("are loaded from content/mural", () => {
    expect(contributions.length).toBeGreaterThan(0);
  });

  // Runs in CI on every push, so a commit that makes two contributions collide fails before it goes live.
  it("fit the board without overlapping each other", () => {
    contributions.forEach((c, i) => {
      const others = contributions.filter((_, j) => j !== i);
      expect(canPlace(c, others, BOARD), c.slug).toBe(true);
    });
  });
});
