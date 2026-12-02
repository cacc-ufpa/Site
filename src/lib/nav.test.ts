import { isCurrentPage, isNavActive } from "@/lib/nav";

describe("isNavActive", () => {
  it("ativa o início só na página inicial", () => {
    expect(isNavActive("/", "/")).toBe(true);
    expect(isNavActive("/", "/eventos")).toBe(false);
  });

  it("ativa a seção na própria página e nas subpáginas", () => {
    expect(isNavActive("/eventos", "/eventos")).toBe(true);
    expect(isNavActive("/eventos", "/eventos/semana-academica")).toBe(true);
  });

  it("não confunde seções com o mesmo prefixo", () => {
    expect(isNavActive("/eventos", "/eventos-antigos")).toBe(false);
  });

  it("ignora a extensão .html das páginas geradas no build", () => {
    expect(isNavActive("/eventos", "/eventos.html")).toBe(true);
  });

  it("reconhece a página inicial gerada como /index.html", () => {
    expect(isNavActive("/", "/index.html")).toBe(true);
    expect(isNavActive("/eventos", "/index.html")).toBe(false);
  });
});

describe("isCurrentPage", () => {
  it("reconhece o link da página aberta, com ou sem a extensão do build", () => {
    expect(isCurrentPage("/eventos", "/eventos")).toBe(true);
    expect(isCurrentPage("/eventos", "/eventos.html")).toBe(true);
    expect(isCurrentPage("/", "/index.html")).toBe(true);
  });

  it("não considera a seção a página atual quando uma subpágina está aberta", () => {
    expect(isCurrentPage("/eventos", "/eventos/semana-academica")).toBe(false);
  });
});
