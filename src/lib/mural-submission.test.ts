import { describe, expect, it } from "vitest";
import {
  MAX_NAME_LENGTH,
  invalidFields,
  matchesContribution,
  matchesSubmission,
  newSubmissionCode,
} from "@/lib/mural-submission";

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
    expect(
      invalidFields({
        name: "Ana",
        turma: String(new Date().getFullYear() + 1),
      }),
    ).toEqual(["turma"]);
  });

  it("flags a name longer than the form allows", () => {
    expect(
      invalidFields({ name: "a".repeat(MAX_NAME_LENGTH + 1), turma: "2023" }),
    ).toEqual(["name"]);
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
  const submission = {
    id: "65a1f0c2e4b0d1a2b3c4d5e6",
    code: "K7P2QX",
  };

  it("finds a submission by the code from the email, however it was typed", () => {
    expect(matchesSubmission("K7P2QX", submission)).toBe(true);
    expect(matchesSubmission(" k7p2qx ", submission)).toBe(true);
  });

  it("finds a submission by its Netlify ID", () => {
    expect(matchesSubmission("65a1f0c2e4b0d1a2b3c4d5e6", submission)).toBe(
      true,
    );
  });

  it("doesn't match another code, or a submission sent without one", () => {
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

  it("finds a contribution by its slug", () => {
    expect(matchesContribution(" 2026-12-01-ana-c4d5e6 ", contribution)).toBe(
      true,
    );
  });

  it("finds a contribution by the code or Netlify ID it was approved with", () => {
    expect(matchesContribution("k7p2qx", contribution)).toBe(true);
    expect(matchesContribution("65a1f0c2e4b0d1a2b3c4d5e6", contribution)).toBe(
      true,
    );
  });

  it("doesn't match by name or part of the slug", () => {
    expect(matchesContribution("Ana", contribution)).toBe(false);
    expect(matchesContribution("2026-12-01-ana", contribution)).toBe(false);
  });
});
