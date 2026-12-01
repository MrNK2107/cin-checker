/** Cleaning, classification, LLPINs and whole-paste handling. */
import { describe, expect, it } from "vitest";
import { checkAll, MAX_ENTRIES, split } from "./batch";
import { checkOne, classify } from "./check";
import { checkLlpin } from "./llpin";
import { clean } from "./normalize";

const context = { currentYear: 2026 };

describe("clean", () => {
  it("removes labels, quotes, spaces and invisible characters, and says so", () => {
    expect(clean(' "CIN No.: l17110 mh1973\u00A0plc019786\u200B", ')).toEqual({
      text: "L17110MH1973PLC019786",
      cleanups: [
        "Removed invisible characters",
        "Removed quotes or punctuation around it",
        "Removed the label in front of the number",
        "Removed spaces",
        "Changed to capital letters",
      ],
    });
  });

  it("turns a pasted en dash into a hyphen", () => {
    expect(clean("AAA\u20131234").text).toBe("AAA-1234");
  });

  it("does not mistake an LLPIN in the CIN series for a label", () => {
    expect(clean("CIN-1234").text).toBe("CIN-1234");
  });

  it("leaves a clean identifier untouched", () => {
    expect(clean("AAA-1234")).toEqual({ text: "AAA-1234", cleanups: [] });
  });
});

describe("classify", () => {
  it.each([
    ["L17110MH1973PLC019786", "company"],
    ["U7220", "company"],
    ["AAA-1234", "llp"],
    ["F12345", "unknown"],
    ["HELLOTHERE", "unknown"],
    ["AB", "unknown"],
  ] as const)("reads %s as %s", (text, kind) => {
    expect(classify(text)).toBe(kind);
  });
});

describe("LLPIN", () => {
  it("accepts a well-formed LLPIN and states what it cannot tell", () => {
    const { issues, details } = checkLlpin("AAA-1234");
    expect(issues).toEqual([]);
    expect(details).toMatchObject({ entity: "LLP", listing: null, state: null, year: null });
  });

  it("adds the missing hyphen and notes it", () => {
    const result = checkOne("aab1234", 1, context);
    expect(result.verdict).toBe("valid");
    expect(result.cleaned).toBe("AAB-1234");
    expect(result.cleanups).toContain("Added the hyphen an LLPIN needs");
  });

  it("names the side that is the wrong length", () => {
    expect(checkLlpin("AA-1234").issues[0]?.message).toContain("3 letters, but there are 2");
    expect(checkLlpin("AAA-12345").issues[0]?.message).toContain("4 digits, but there are 5");
  });

  it("points at a digit in the letters and a letter in the digits", () => {
    expect(checkLlpin("A0A-1234").issues[0]?.message).toContain(
      'the 2nd character is "0": the digit "0" should probably be the letter "O"',
    );
    expect(checkLlpin("AAA-12O4").issues[0]?.message).toContain('the 7th character is "O"');
  });

  it("rejects more than one hyphen", () => {
    expect(checkLlpin("AA-A-1234").issues[0]?.message).toContain("this has 2");
  });
});

describe("checkOne", () => {
  it("removes hyphens someone used to group a CIN", () => {
    const result = checkOne("U72200-KA-2014-PTC-075612", 3, context);
    expect(result.verdict).toBe("valid");
    expect(result.cleanups).toContain("Removed hyphens (a CIN has none)");
  });

  it("recognises a foreign company number and explains the page's scope", () => {
    expect(checkOne("F12345", 1, context).issues[0]?.message).toContain("FCRN");
  });

  it("explains a line that is neither", () => {
    const result = checkOne("hello there", 1, context);
    expect(result.verdict).toBe("invalid");
    expect(result.issues[0]?.message).toContain("neither a CIN");
  });

  it("gives a warning verdict for a well-formed but contradictory CIN", () => {
    expect(checkOne("L72200KA2014PTC075612", 1, context).verdict).toBe("warning");
  });
});

describe("checkAll", () => {
  it("keeps line numbers, skips blank lines and splits spreadsheet separators", () => {
    expect(split("A\n\n  \nB, C\tD")).toEqual([
      { raw: "A", line: 1 },
      { raw: "B", line: 4 },
      { raw: " C", line: 4 },
      { raw: "D", line: 4 },
    ]);
  });

  it("marks repeats with the line they first appeared on, after cleaning", () => {
    const { results, summary } = checkAll("AAA-1234\nl17110mh1973plc019786\naaa1234", context);
    expect(results[2]?.duplicateOf).toBe(1);
    expect(summary).toEqual({
      total: 3,
      valid: 3,
      warning: 0,
      invalid: 0,
      duplicates: 1,
      companies: 1,
      llps: 2,
    });
  });

  it("returns an empty batch for empty input", () => {
    expect(checkAll("  \n\n", context)).toMatchObject({
      results: [],
      skipped: 0,
      summary: { total: 0 },
    });
  });

  it("caps very long pastes and reports how many were skipped", () => {
    const input = Array.from(
      { length: MAX_ENTRIES + 7 },
      (_, index) => `AAA-${String(index % 10000).padStart(4, "0")}`,
    ).join("\n");
    const batch = checkAll(input, context);
    expect(batch.results).toHaveLength(MAX_ENTRIES);
    expect(batch.skipped).toBe(7);
  });

  it("checks 500 lines quickly", () => {
    const input = Array.from({ length: 500 }, () => "L17110MH1973PLC019786").join("\n");
    const started = performance.now();
    checkAll(input, context);
    expect(performance.now() - started).toBeLessThan(250);
  });
});
