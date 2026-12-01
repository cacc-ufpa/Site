import { describe, expect, it } from "vitest";

import { dataPtBr, isoDate } from "@/lib/portal-content";

describe("isoDate", () => {
  it("pads single-digit months and days", () => {
    expect(isoDate("2027-11-1")).toBe("2027-11-01");
    expect(isoDate("2027-3-9")).toBe("2027-03-09");
  });

  it("keeps values that are already ISO or not dates", () => {
    expect(isoDate("2026-11-09")).toBe("2026-11-09");
    expect(isoDate("em breve")).toBe("em breve");
    expect(isoDate(undefined)).toBe("");
  });
});

describe("dataPtBr", () => {
  it("formats a normalized date as DD/MM/YYYY", () => {
    expect(dataPtBr(isoDate("2027-11-1"))).toBe("01/11/2027");
  });
});
