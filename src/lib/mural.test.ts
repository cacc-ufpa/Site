import { describe, expect, it } from "vitest";
import { boardFor, canPlace } from "@/lib/mural-geometry";
import { readApproved } from "../../scripts/mural-files";

describe("approved contributions", () => {
  // Roda no CI a cada push, então um commit que faz duas contribuições colidirem falha antes de ir ao ar.
  it("fit the board without overlapping each other", async () => {
    const contributions = await readApproved();
    const board = boardFor(contributions);
    contributions.forEach((c, i) => {
      const others = contributions.filter((_, j) => j !== i);
      expect(canPlace(c, others, board), c.slug).toBe(true);
    });
  });
});
