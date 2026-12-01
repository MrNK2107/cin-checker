/** CIN checking: real CINs from public filings decode correctly, and every kind of mistake is named. */
import { describe, expect, it } from "vitest";
import { checkCin } from "./cin";
import { explainLength } from "./cin-length";

const context = { currentYear: 2026 };
const messages = (text: string): string[] =>
  checkCin(text, context).issues.map((issue) => issue.message);

describe("real CINs (from annual reports and MCA-derived registries)", () => {
  it("decodes the example in the brief (Reliance Industries)", () => {
    const { issues, details } = checkCin("L17110MH1973PLC019786", context);
    expect(issues).toEqual([]);
    expect(details).toEqual({
      entity: "Company",
      listing: "Listed",
      state: "Maharashtra (ROC Mumbai)",
      year: 1973,
      companyType: "Public limited company",
      industryCode: "17110",
      registration: "019786",
    });
  });

  it.each([
    ["L65993PN2007PLC130076", "Maharashtra (ROC Pune)"],
    ["L29269TZ1962PLC000463", "Tamil Nadu (ROC Coimbatore)"],
    ["U72200KA2014PTC075612", "Karnataka"],
    ["U15549PN1992FTC065522", "Maharashtra (ROC Pune)"],
    ["L72200TG1991PLC013134", "Telangana"],
  ])("accepts %s as %s", (cin, state) => {
    const { issues, details } = checkCin(cin, context);
    expect(issues).toEqual([]);
    expect(details?.state).toBe(state);
  });

  it("reads an unlisted private company", () => {
    const { details } = checkCin("U72200KA2014PTC075612", context);
    expect(details?.listing).toBe("Unlisted");
    expect(details?.companyType).toBe("Private limited company");
  });
});

describe("segment errors", () => {
  it("rejects a first character other than L or U", () => {
    expect(messages("X17110MH1973PLC019786")).toEqual([
      'The 1st character must be "L" (listed) or "U" (unlisted), not "X".',
    ]);
  });

  it("points at a letter O typed for a zero in the industry code", () => {
    expect(messages("L1711OMH1973PLC019786")).toEqual([
      'Characters 2–6 (industry code) must be digits, but the 6th character is "O": the letter "O" should probably be the digit "0".',
    ]);
  });

  it("names the right CIN code for a state written the ISO or GST way", () => {
    expect(messages("U72200CG2014PTC075612")[0]).toContain(
      'CINs write this state as "CT", not "CG"',
    );
    expect(messages("U72200TS2014PTC075612")[0]).toContain('"TG"');
  });

  it("rejects an unknown state code", () => {
    expect(messages("U72200ZZ2014PTC075612")[0]).toContain('"ZZ" is not one');
  });

  it("points at a digit inside the state code", () => {
    expect(messages("U72200K12014PTC075612")[0]).toContain('the 8th character is "1"');
  });

  it("rejects a future year and a year before company law", () => {
    expect(messages("U72200KA2099PTC075612")).toEqual(["The year 2099 is in the future."]);
    expect(messages("U72200KA1820PTC075612")[0]).toContain("before Indian company law began");
  });

  it("rejects an unknown company type", () => {
    expect(messages("U72200KA2014XYZ075612")[0]).toContain('"XYZ" is not one');
  });

  it("points at a letter in the registration number", () => {
    expect(messages("U72200KA2014PTC07561O")[0]).toContain('the 21st character is "O"');
  });

  it("reports every faulty segment, not just the first, and marks them", () => {
    const { issues, segments } = checkCin("X7220OKA2099PTC075612", context);
    expect(issues.map((issue) => issue.segment)).toEqual(["listing", "industry", "year"]);
    expect(segments.filter((segment) => segment.faulty).map((segment) => segment.key)).toEqual([
      "listing",
      "industry",
      "year",
    ]);
  });
});

describe("cross-segment warnings", () => {
  it("flags a listed private company", () => {
    const { issues } = checkCin("L72200KA2014PTC075612", context);
    expect(issues).toHaveLength(1);
    expect(issues[0]?.level).toBe("warning");
    expect(issues[0]?.message).toContain("cannot list its shares");
  });

  it("flags a one person company dated before OPCs existed", () => {
    const { issues } = checkCin("U72200KA2010OPC075612", context);
    expect(issues[0]?.level).toBe("warning");
    expect(issues[0]?.message).toContain("from 2014, but this says 2010");
  });

  it("accepts a one person company from 2014 on", () => {
    expect(checkCin("U72200KA2019OPC075612", context).issues).toEqual([]);
  });
});

describe("wrong length", () => {
  it("says how many characters are missing and where", () => {
    expect(explainLength("U7220KA2014PTC075612")).toBe(
      "This is 20 characters: 1 character short of the 21 a CIN needs. The part before the state code should be 6 characters (L or U, then a 5-digit industry code) but has 5.",
    );
  });

  it("finds an extra digit in the registration number", () => {
    expect(explainLength("U72200KA2014PTC0756123")).toContain(
      "The registration number at the end should be 6 digits but has 7.",
    );
  });

  it("falls back to the count when the middle cannot be found", () => {
    expect(explainLength("U72200")).toBe(
      "This is 6 characters: 15 characters short of the 21 a CIN needs.",
    );
  });

  it("returns no segments or details for a wrong-length CIN", () => {
    const checked = checkCin("U72200KA2014PTC07561", context);
    expect(checked.segments).toEqual([]);
    expect(checked.details).toBeNull();
  });
});
