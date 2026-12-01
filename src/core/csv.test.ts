/** CSV export: correct quoting, UTF-8 for Excel, and no formula injection. */
import { describe, expect, it } from "vitest";
import { checkAll } from "./batch";
import { cell, CSV_HEADERS, toCsv } from "./csv";

describe("cell", () => {
  it("quotes commas, quotes and newlines", () => {
    expect(cell('a,"b"')).toBe('"a,""b"""');
    expect(cell("two\nlines")).toBe('"two\nlines"');
  });

  it("defuses spreadsheet formulas", () => {
    expect(cell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(cell("-1+1")).toBe("'-1+1");
    expect(cell("@SUM(A1)")).toBe("'@SUM(A1)");
  });

  it("leaves plain values and empty cells alone", () => {
    expect(cell("AAA-1234")).toBe("AAA-1234");
    expect(cell(1973)).toBe("1973");
    expect(cell(null)).toBe("");
  });
});

describe("toCsv", () => {
  it("writes a BOM, a header and one CRLF row per result", () => {
    const { results } = checkAll("L17110MH1973PLC019786\nAAA-1234\nAAA-1234\n=1+1", {
      currentYear: 2026,
    });
    const csv = toCsv(results);
    const lines = csv.split("\r\n");
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(lines[0]).toBe(`\uFEFF${CSV_HEADERS.join(",")}`);
    expect(lines[1]).toBe(
      "1,L17110MH1973PLC019786,L17110MH1973PLC019786,Valid,Company,Listed,Maharashtra (ROC Mumbai),1973,Public limited company,17110,",
    );
    expect(lines[3]).toContain("Repeat of line 2");
    expect(lines[4]).toMatch(/^4,'=1\+1,'=1\+1,Invalid,/);
  });
});
