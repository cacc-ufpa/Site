import { describe, expect, it } from "vitest";

import { BinaryRain } from "@/components/site/binary-rain";

const column = (rain: BinaryRain) =>
  Array.from(rain.brightness, (value) => Number(value.toFixed(2)));

describe("BinaryRain", () => {
  it("lights each cell a drop passes and fades the trail behind it", () => {
    const rain = new BinaryRain(1, 4, () => 0.99);
    rain.heads[0] = 0;
    rain.speeds[0] = 1;

    rain.step();
    expect(column(rain)).toEqual([0, 1, 0, 0]);
    rain.step();
    expect(column(rain)).toEqual([0, 0.88, 1, 0]);
  });

  it("lights every row it skips when falling more than one row per step", () => {
    const rain = new BinaryRain(1, 4, () => 0.99);
    rain.heads[0] = -0.5;
    rain.speeds[0] = 2.5;

    rain.step();
    expect(column(rain)).toEqual([1, 1, 1, 0]);
  });

  it("flips a single cell's digit", () => {
    const rain = new BinaryRain(2, 2, () => 0.99);
    rain.flip(1, 0);

    expect(Array.from(rain.digits)).toEqual([1, 0, 1, 1]);
  });

  it("sends a drop back above the top once it leaves the bottom", () => {
    const rain = new BinaryRain(1, 4, () => 0.5);
    rain.heads[0] = 3.5;
    rain.speeds[0] = 1;

    rain.step();
    expect(rain.heads[0]).toBeLessThan(0);
  });
});
