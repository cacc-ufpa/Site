import { describe, expect, it } from "vitest";

import {
  dataPtBr,
  eventSummary,
  eventoPassado,
  oportunidadeAberta,
  produtoAVenda,
  statusOportunidade,
  today,
  whatsappLink,
} from "@/lib/content";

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

describe("oportunidadeAberta", () => {
  const hoje = "2026-12-01";

  it("follows the deadline when there is one", () => {
    expect(
      oportunidadeAberta({ deadline: "2026-12-01", status: "" }, hoje),
    ).toBe(true);
    expect(
      oportunidadeAberta({ deadline: "2026-11-30", status: "aberta" }, hoje),
    ).toBe(false);
  });

  it("never assumes an opportunity without deadline or status is open", () => {
    expect(oportunidadeAberta({ deadline: "", status: "" }, hoje)).toBe(false);
    expect(
      oportunidadeAberta({ deadline: "", status: "sem_prazo" }, hoje),
    ).toBe(true);
  });

  it("lets a closed status win over a future deadline", () => {
    expect(
      oportunidadeAberta({ deadline: "2026-12-31", status: "cancelada" }, hoje),
    ).toBe(false);
  });
});

describe("statusOportunidade", () => {
  it("names the state shown to students", () => {
    const hoje = "2026-12-01";
    expect(statusOportunidade({ deadline: "", status: "consulta" }, hoje)).toBe(
      "Consultar fonte oficial",
    );
    expect(
      statusOportunidade({ deadline: "2026-11-30", status: "" }, hoje),
    ).toBe("Prazo encerrado");
    expect(statusOportunidade({ deadline: "", status: "" }, hoje)).toBe(
      "Situação a confirmar",
    );
  });
});

describe("dataPtBr", () => {
  it("formats an ISO date as DD/MM/YYYY", () => {
    expect(dataPtBr("2027-11-01")).toBe("01/11/2027");
  });

  it("keeps anything else as typed", () => {
    expect(dataPtBr("em breve")).toBe("em breve");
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

describe("whatsappLink", () => {
  it("uses the product's number, falling back to the site's", () => {
    expect(
      whatsappLink({ title: "Camiseta", whatsapp: "" }, "+55 (91) 90000-0000"),
    ).toBe(
      "https://wa.me/5591900000000?text=Ol%C3%A1!%20Tenho%20interesse%20em%3A%20Camiseta",
    );
    expect(
      whatsappLink({ title: "X", whatsapp: "5591911111111" }, "5591900000000"),
    ).toContain("wa.me/5591911111111");
  });
});

describe("eventSummary", () => {
  it("takes the first plain paragraph, skipping headings and images", () => {
    expect(
      eventSummary(
        "## Título\n\n![capa](/a.png)\n\nUma **oficina** com [link](https://x.y).\n\nOutro.",
      ),
    ).toBe("Uma oficina com link.");
  });
});
