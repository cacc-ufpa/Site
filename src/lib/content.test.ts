import { describe, expect, it } from "vitest";

import {
  clockTime,
  eventoPassado,
  httpUrl,
  produtoAVenda,
  today,
} from "@/lib/content";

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
    expect(httpUrl(" https://github.com/cacc ")).toBe(
      "https://github.com/cacc",
    );
    expect(httpUrl("http://ufpa.br/")).toBe("http://ufpa.br/");
  });

  it("drops anything else, leaving the card without a link", () => {
    expect(httpUrl("")).toBe("");
    expect(httpUrl(undefined)).toBe("");
    expect(httpUrl("github.com/cacc")).toBe("");
    expect(httpUrl("javascript:alert(1)")).toBe("");
  });
});

describe("produtoAVenda", () => {
  it("treats a price with an amount as on sale", () => {
    expect(produtoAVenda({ price: "R$ 35,00" })).toBe(true);
  });

  it("treats a price without an amount as not on sale yet", () => {
    expect(produtoAVenda({ price: "Em breve" })).toBe(false);
    expect(produtoAVenda({ price: "" })).toBe(false);
  });
});

describe("today", () => {
  it("uses Belém's date even when UTC is already on the next day", () => {
    // 22:00 in Belém (UTC-3) is 01:00 UTC on the next day.
    expect(today(new Date("2026-12-02T01:00:00Z"))).toBe("2026-12-01");
  });

  it("turns at midnight in Belém", () => {
    expect(today(new Date("2026-12-02T03:00:00Z"))).toBe("2026-12-02");
  });
});

describe("eventoPassado", () => {
  const hoje = "2026-12-01";

  it("keeps an event dated today among the upcoming ones", () => {
    expect(eventoPassado({ date: "2026-12-01", status: "" }, hoje)).toBe(false);
  });

  it("treats an event dated before today as past", () => {
    expect(eventoPassado({ date: "2026-11-30", status: "" }, hoje)).toBe(true);
  });

  it("lets the status override the date", () => {
    expect(
      eventoPassado({ date: "2026-11-30", status: "upcoming" }, hoje),
    ).toBe(false);
    expect(eventoPassado({ date: "2026-12-10", status: "past" }, hoje)).toBe(
      true,
    );
  });
});
