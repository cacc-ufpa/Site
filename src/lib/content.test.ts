import { describe, expect, it } from "vitest";

import { clockTime, httpUrl } from "@/lib/content";

describe("clockTime", () => {
  it("rewrites hand-typed times as HH:MM", () => {
    expect(clockTime("9:00")).toBe("09:00");
    expect(clockTime("09:00h")).toBe("09:00");
    expect(clockTime("09:30h")).toBe("09:30");
    expect(clockTime("9h30")).toBe("09:30");
    expect(clockTime("19h")).toBe("19:00");
  });

  it("rewrites both ends of a time range", () => {
    expect(clockTime("08h às 18h")).toBe("08:00 às 18:00");
    expect(clockTime("9:00 - 13:00")).toBe("09:00 - 13:00");
  });

  it("keeps text without a time", () => {
    expect(clockTime("A definir")).toBe("A definir");
    expect(clockTime(undefined)).toBe("");
  });
});

describe("httpUrl", () => {
  it("keeps absolute http(s) links", () => {
    expect(httpUrl(" https://github.com/cacc ")).toBe("https://github.com/cacc");
    expect(httpUrl("http://ufpa.br/")).toBe("http://ufpa.br/");
  });

  it("drops anything else, leaving the card without a link", () => {
    expect(httpUrl("")).toBe("");
    expect(httpUrl(undefined)).toBe("");
    expect(httpUrl("github.com/cacc")).toBe("");
    expect(httpUrl("javascript:alert(1)")).toBe("");
  });
});
