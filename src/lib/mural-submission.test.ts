import { describe, expect, it } from "vitest";
import { invalidFields, matchesSubmission, newSubmissionCode } from "@/lib/mural-submission";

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

describe("newSubmissionCode", () => {
  it("makes six characters a moderator can't misread", () => {
    expect(newSubmissionCode()).toMatch(/^[2-9A-HJKMNP-Z]{6}$/);
  });
});

describe("matchesSubmission", () => {
  const submission = { id: "65a1f0c2e4b0d1a2b3c4d5e6", data: { code: "K7P2QX" } };

  it("finds a submission by the code from the email, however it was typed", () => {
    expect(matchesSubmission("K7P2QX", submission)).toBe(true);
    expect(matchesSubmission(" k7p2qx ", submission)).toBe(true);
  });

  it("finds a submission by its Netlify ID", () => {
    expect(matchesSubmission("65a1f0c2e4b0d1a2b3c4d5e6", submission)).toBe(true);
  });

  it("doesn't match another code, or a submission sent without one", () => {
    expect(matchesSubmission("K7P2QY", submission)).toBe(false);
    expect(matchesSubmission("", { id: "abc", data: {} })).toBe(false);
  });
});
