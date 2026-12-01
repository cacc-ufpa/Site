import { describe, expect, it } from "vitest";
import { invalidFields } from "@/lib/mural-submission";

describe("invalidFields", () => {
  it("accepts a name and an entry year", () => {
    expect(invalidFields({ name: "Ana", turma: "2023" })).toEqual([]);
  });

  it("flags a missing name", () => {
    expect(invalidFields({ name: "   ", turma: "2023" })).toEqual(["name"]);
  });

  it("flags an entry year that isn't a plausible four-digit year", () => {
    expect(invalidFields({ name: "Ana", turma: "23" })).toEqual(["turma"]);
    expect(invalidFields({ name: "Ana", turma: "1900" })).toEqual(["turma"]);
    expect(invalidFields({ name: "Ana", turma: String(new Date().getFullYear() + 1) })).toEqual([
      "turma",
    ]);
  });

  it("flags every empty field at once", () => {
    expect(invalidFields({ name: "", turma: "" })).toEqual(["name", "turma"]);
  });
});
