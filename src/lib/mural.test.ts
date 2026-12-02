import { describe, expect, it } from "vitest";
import { boardFor, canPlace } from "@/lib/mural-geometry";
import { readApproved } from "../../scripts/mural-files";

describe("approved contributions", () => {
  // Runs in CI on every push, so a commit that makes two contributions collide fails before it goes live.
  it("fit the board without overlapping each other", async () => {
    const contributions = await readApproved();
    const board = boardFor(contributions);
    contributions.forEach((c, i) => {
      const others = contributions.filter((_, j) => j !== i);
      expect(canPlace(c, others, board), c.slug).toBe(true);
    });
  });
});
