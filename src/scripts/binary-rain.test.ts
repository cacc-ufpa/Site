import { describe, expect, it } from "vitest";

import { BinaryRain } from "@/scripts/binary-rain";

const column = (rain: BinaryRain) =>
  Array.from(rain.brightness, (value) => Number(value.toFixed(2)));

describe("BinaryRain", () => {
  it("acende cada célula por onde a gota passa e apaga o rastro atrás dela", () => {
    const rain = new BinaryRain(1, 4, () => 0.99);
    rain.heads[0] = 0;
    rain.speeds[0] = 1;

    rain.step();
    expect(column(rain)).toEqual([0, 1, 0, 0]);
    rain.step();
    expect(column(rain)).toEqual([0, 0.88, 1, 0]);
  });

  it("acende cada linha que pula ao cair mais de uma linha por passo", () => {
    const rain = new BinaryRain(1, 4, () => 0.99);
    rain.heads[0] = -0.5;
    rain.speeds[0] = 2.5;

    rain.step();
    expect(column(rain)).toEqual([1, 1, 1, 0]);
  });

  it("troca o dígito de uma única célula", () => {
    const rain = new BinaryRain(2, 2, () => 0.99);
    rain.flip(1, 0);

    expect(Array.from(rain.digits)).toEqual([1, 0, 1, 1]);
  });

  it("manda a gota de volta para cima do topo quando ela sai por baixo", () => {
    const rain = new BinaryRain(1, 4, () => 0.5);
    rain.heads[0] = 3.5;
    rain.speeds[0] = 1;

    rain.step();
    expect(rain.heads[0]).toBeLessThan(0);
  });
});
