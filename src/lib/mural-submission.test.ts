import { describe, expect, it } from "vitest";
import {
  MAX_NAME_LENGTH,
  invalidFields,
  matchesContribution,
  matchesSubmission,
  newSubmissionCode,
} from "@/lib/mural-submission";

describe("invalidFields", () => {
  it("aceita um nome e um ano de ingresso", () => {
    expect(invalidFields({ name: "Ana", turma: "2023" })).toEqual([]);
  });

  it("aponta a falta do nome", () => {
    expect(invalidFields({ name: "   ", turma: "2023" })).toEqual(["name"]);
  });

  it("aponta um ano de ingresso que não é um ano plausível de quatro dígitos", () => {
    expect(invalidFields({ name: "Ana", turma: "23" })).toEqual(["turma"]);
    expect(invalidFields({ name: "Ana", turma: "1900" })).toEqual(["turma"]);
    expect(
      invalidFields({
        name: "Ana",
        turma: String(new Date().getFullYear() + 1),
      }),
    ).toEqual(["turma"]);
  });

  it("aponta um nome mais longo do que o formulário permite", () => {
    expect(
      invalidFields({ name: "a".repeat(MAX_NAME_LENGTH + 1), turma: "2023" }),
    ).toEqual(["name"]);
  });

  it("aponta todos os campos vazios de uma vez", () => {
    expect(invalidFields({ name: "", turma: "" })).toEqual(["name", "turma"]);
  });
});

describe("newSubmissionCode", () => {
  it("gera seis caracteres que um moderador não tem como confundir", () => {
    expect(newSubmissionCode()).toMatch(/^[2-9A-HJKMNP-Z]{6}$/);
  });
});

describe("matchesSubmission", () => {
  const submission = {
    id: "65a1f0c2e4b0d1a2b3c4d5e6",
    code: "K7P2QX",
  };

  it("encontra um envio pelo código do e-mail, como quer que tenha sido digitado", () => {
    expect(matchesSubmission("K7P2QX", submission)).toBe(true);
    expect(matchesSubmission(" k7p2qx ", submission)).toBe(true);
  });

  it("encontra um envio pelo seu ID no Netlify", () => {
    expect(matchesSubmission("65a1f0c2e4b0d1a2b3c4d5e6", submission)).toBe(
      true,
    );
  });

  it("não corresponde a outro código nem a um envio feito sem código", () => {
    expect(matchesSubmission("K7P2QY", submission)).toBe(false);
    expect(matchesSubmission("", { id: "abc", code: "" })).toBe(false);
  });
});

describe("matchesContribution", () => {
  const contribution = {
    slug: "2026-12-01-ana-c4d5e6",
    code: "K7P2QX",
    submission: "65a1f0c2e4b0d1a2b3c4d5e6",
  };

  it("encontra uma contribuição pelo slug", () => {
    expect(matchesContribution(" 2026-12-01-ana-c4d5e6 ", contribution)).toBe(
      true,
    );
  });

  it("encontra uma contribuição pelo código ou pelo ID do Netlify com que foi aprovada", () => {
    expect(matchesContribution("k7p2qx", contribution)).toBe(true);
    expect(matchesContribution("65a1f0c2e4b0d1a2b3c4d5e6", contribution)).toBe(
      true,
    );
  });

  it("não corresponde pelo nome nem por parte do slug", () => {
    expect(matchesContribution("Ana", contribution)).toBe(false);
    expect(matchesContribution("2026-12-01-ana", contribution)).toBe(false);
  });
});
