import { describe, expect, it } from "vitest";

import {
  dataPtBr,
  eventSummary,
  eventoPassado,
  inlineSegments,
  oportunidadeAberta,
  produtoAVenda,
  statusOportunidade,
  today,
  whatsappLink,
} from "@/lib/content";

describe("today", () => {
  it("usa a data de Belém mesmo quando em UTC já é o dia seguinte", () => {
    // 22:00 em Belém (UTC-3) é 01:00 UTC do dia seguinte.
    expect(today(new Date("2026-12-02T01:00:00Z"))).toBe("2026-12-01");
  });

  it("vira à meia-noite em Belém", () => {
    expect(today(new Date("2026-12-02T03:00:00Z"))).toBe("2026-12-02");
  });
});

describe("eventoPassado", () => {
  const hoje = "2026-12-01";

  it("mantém um evento com a data de hoje entre os próximos", () => {
    expect(eventoPassado({ date: "2026-12-01", status: "" }, hoje)).toBe(false);
  });

  it("considera passado um evento com data anterior a hoje", () => {
    expect(eventoPassado({ date: "2026-11-30", status: "" }, hoje)).toBe(true);
  });

  it("deixa o status sobrepor a data", () => {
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

  it("segue o prazo quando existe um", () => {
    expect(
      oportunidadeAberta({ deadline: "2026-12-01", status: "" }, hoje),
    ).toBe(true);
    expect(
      oportunidadeAberta({ deadline: "2026-11-30", status: "aberta" }, hoje),
    ).toBe(false);
  });

  it("nunca considera aberta uma oportunidade sem prazo nem status", () => {
    expect(oportunidadeAberta({ deadline: "", status: "" }, hoje)).toBe(false);
    expect(
      oportunidadeAberta({ deadline: "", status: "sem_prazo" }, hoje),
    ).toBe(true);
  });

  it("deixa um status encerrado prevalecer sobre um prazo futuro", () => {
    expect(
      oportunidadeAberta({ deadline: "2026-12-31", status: "cancelada" }, hoje),
    ).toBe(false);
  });
});

describe("statusOportunidade", () => {
  it("nomeia a situação exibida aos estudantes", () => {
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
  it("formata uma data ISO como DD/MM/AAAA", () => {
    expect(dataPtBr("2027-11-01")).toBe("01/11/2027");
  });

  it("mantém qualquer outro valor como foi digitado", () => {
    expect(dataPtBr("em breve")).toBe("em breve");
  });
});

describe("produtoAVenda", () => {
  it("considera à venda um preço com valor", () => {
    expect(produtoAVenda({ price: "R$ 35,00" })).toBe(true);
  });

  it("considera ainda não à venda um preço sem valor", () => {
    expect(produtoAVenda({ price: "Em breve" })).toBe(false);
    expect(produtoAVenda({ price: "" })).toBe(false);
  });
});

describe("whatsappLink", () => {
  it("usa o número do produto e, na falta dele, o do site", () => {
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
  it("pega o primeiro parágrafo de texto, pulando títulos e imagens", () => {
    expect(
      eventSummary(
        "## Título\n\n![capa](/a.png)\n\nUma **oficina** com [link](https://x.y).\n\nOutro.",
      ),
    ).toBe("Uma oficina com link.");
  });
});

describe("inlineSegments", () => {
  const plain = (text: string) => ({ text, bold: false, italic: false });

  it("separa os trechos em negrito e em itálico do resto do texto", () => {
    expect(inlineSegments("estuda **cibersegurança** e _redes_.")).toEqual([
      plain("estuda "),
      { text: "cibersegurança", bold: true, italic: false },
      plain(" e "),
      { text: "redes", bold: false, italic: true },
      plain("."),
    ]);
  });

  it("aceita itálico dentro do negrito", () => {
    expect(inlineSegments("**_Particle Swarm Optimization_ (PSO)**")).toEqual([
      { text: "Particle Swarm Optimization", bold: true, italic: true },
      { text: " (PSO)", bold: true, italic: false },
    ]);
  });

  it("mantém marcadores sem par e sublinhados dentro de palavras como foram digitados", () => {
    expect(inlineSegments("2 ** 3")).toEqual([plain("2 ** 3")]);
    expect(inlineSegments("snake_case_name")).toEqual([
      plain("snake_case_name"),
    ]);
  });
});
