import { describe, expect, it } from "vitest";
import type { z } from "zod";
import {
  clockTime,
  contribuicaoSchema,
  eventoSchema,
  gestaoSchema,
  isoDate,
  oportunidadeSchema,
} from "@/lib/schemas";

/** Os campos que uma validação rejeitou, por caminho. */
const rejected = (result: z.ZodSafeParseResult<unknown>) =>
  result.error?.issues.map((issue) => issue.path.join(".")) ?? [];

describe("clockTime", () => {
  it("rewrites hand-typed times as HH:MM", () => {
    expect(clockTime("9:00")).toBe("09:00");
    expect(clockTime("09:00h")).toBe("09:00");
    expect(clockTime("9h30")).toBe("09:30");
    expect(clockTime("19h")).toBe("19:00");
  });

  it("rewrites both ends of a time range and keeps text without a time", () => {
    expect(clockTime("08h às 18h")).toBe("08:00 às 18:00");
    expect(clockTime("A definir")).toBe("A definir");
  });
});

describe("isoDate", () => {
  it("pads single-digit months and days", () => {
    expect(isoDate("2027-11-1")).toBe("2027-11-01");
    expect(isoDate("2027-3-9")).toBe("2027-03-09");
  });

  it("accepts the Date YAML makes of an unquoted date", () => {
    expect(isoDate(new Date("2026-12-01T00:00:00Z"))).toBe("2026-12-01");
  });

  it("keeps anything else as typed, for the schema to reject", () => {
    expect(isoDate("AAAA-MM-DD")).toBe("AAAA-MM-DD");
    expect(isoDate(undefined)).toBe("");
  });
});

describe("eventoSchema", () => {
  const evento = { title: "Oficina", date: "2026-12-1", time: "9h" };

  it("normalizes date and time and fills the defaults", () => {
    expect(eventoSchema.parse(evento)).toMatchObject({
      date: "2026-12-01",
      time: "09:00",
      status: "",
      url: "",
      published: true,
      draft: false,
    });
  });

  it("rejects a placeholder date, a relative link and an unknown status", () => {
    expect(
      rejected(eventoSchema.safeParse({ ...evento, date: "AAAA-MM-DD" })),
    ).toEqual(["date"]);
    expect(
      rejected(eventoSchema.safeParse({ ...evento, url: "sympla.com.br/x" })),
    ).toEqual(["url"]);
    expect(
      rejected(eventoSchema.safeParse({ ...evento, status: "cancelled" })),
    ).toEqual(["status"]);
  });

  it("requires a title", () => {
    expect(rejected(eventoSchema.safeParse({ date: "2026-12-01" }))).toEqual([
      "title",
    ]);
  });
});

describe("oportunidadeSchema", () => {
  it("accepts the status in any case and drops empty tags", () => {
    expect(
      oportunidadeSchema.parse({
        title: "Vaga",
        status: "Aberta",
        tags: ["", "IA"],
      }),
    ).toMatchObject({
      status: "aberta",
      tags: ["IA"],
      category: "Outras",
      deadline: "",
    });
  });

  it("rejects a status the site doesn't know", () => {
    expect(
      rejected(
        oportunidadeSchema.safeParse({ title: "Vaga", status: "aberto" }),
      ),
    ).toEqual(["status"]);
  });
});

describe("gestaoSchema", () => {
  it("accepts e-mail links for members", () => {
    const parsed = gestaoSchema.parse({
      members: [
        { name: "Ana", links: [{ label: "E-mail", url: "mailto:a@b.c" }] },
      ],
    });
    expect(parsed.members[0]?.links[0]?.url).toBe("mailto:a@b.c");
  });
});

describe("contribuicaoSchema", () => {
  it("requires the fields the approval script writes", () => {
    expect(
      rejected(
        contribuicaoSchema.safeParse({
          name: "Ana",
          turma: "2024",
          image: "/images/mural/a.png",
          x: 0,
          y: 0,
          width: 10,
          height: 10,
          date: "2026-12-01",
        }),
      ),
    ).toEqual(["code", "submission"]);
  });
});
