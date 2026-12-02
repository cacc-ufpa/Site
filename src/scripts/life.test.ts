import { describe, expect, it } from "vitest";

import { Life } from "@/scripts/life";

const liveCells = (life: Life) => {
  const cells: string[] = [];
  for (let row = 0; row < life.rows; row++) {
    for (let col = 0; col < life.cols; col++)
      if (life.isAlive(col, row)) cells.push(`${col},${row}`);
  }
  return cells;
};

describe("Life", () => {
  it("alterna um blinker entre horizontal e vertical", () => {
    const life = new Life(5, 5);
    [1, 2, 3].forEach((col) => life.revive(col, 2));

    life.step();
    expect(liveCells(life)).toEqual(["2,1", "2,2", "2,3"]);
    life.step();
    expect(liveCells(life)).toEqual(["1,2", "2,2", "3,2"]);
    expect(life.quietSteps).toBe(2);
  });

  it("move um glider uma célula na diagonal a cada quatro passos, dando a volta nas bordas", () => {
    const life = new Life(6, 6);
    life.addGlider(3, 3);
    const start = liveCells(life);

    for (let i = 0; i < 4 * 6; i++) life.step();

    expect(liveCells(life)).toEqual(start);
    expect(life.population).toBe(5);
  });

  it("apaga as células mortas aos poucos em vez de zerá-las", () => {
    const life = new Life(5, 5);
    life.revive(2, 2);

    life.step();

    expect(life.population).toBe(0);
    expect(life.brightness[2 * 5 + 2]).toBeGreaterThan(0);
    expect(life.brightness[2 * 5 + 2]).toBeLessThan(1);
  });
});
