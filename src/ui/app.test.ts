// @vitest-environment jsdom
/** The page as a person uses it: paste, filter, copy, download, clear. Runs against the real index.html. */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEBOUNCE_MS, lineCountText, startApp } from "./app";
import { byId } from "./dom";
import { csvFileName } from "./export";

const markup = readFileSync(resolve(process.cwd(), "index.html"), "utf8");
const FIXED_NOW = new Date("2026-12-01T10:00:00Z");

function mount(): void {
  document.body.innerHTML = new DOMParser().parseFromString(markup, "text/html").body.innerHTML;
  startApp(
    {
      input: byId("input", HTMLTextAreaElement),
      lineCount: byId("line-count", HTMLElement),
      example: byId("example", HTMLButtonElement),
      clear: byId("clear", HTMLButtonElement),
      status: byId("status", HTMLElement),
      toolbar: byId("toolbar", HTMLElement),
      notice: byId("notice", HTMLElement),
      list: byId("results-list", HTMLOListElement),
      empty: byId("empty", HTMLElement),
    },
    () => FIXED_NOW,
  );
}

const $ = (selector: string): HTMLElement => {
  const element = document.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`No ${selector}`);
  return element;
};
const rows = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>(".row")];
const type = (text: string): void => {
  const input = byId("input", HTMLTextAreaElement);
  input.value = text;
  input.dispatchEvent(new Event("input"));
  vi.advanceTimersByTime(DEBOUNCE_MS);
};

beforeEach(() => {
  vi.useFakeTimers();
  mount();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("empty page", () => {
  it("teaches the format by decoding the brief's CIN", () => {
    expect($(".intro-id").textContent).toBe("L17110MH1973PLC019786");
    expect(document.querySelectorAll(".intro .seg")).toHaveLength(6);
    expect($("#status").textContent).toBe("Nothing to check yet.");
    expect(byId("clear", HTMLButtonElement).disabled).toBe(true);
    expect($("#toolbar").children).toHaveLength(0);
  });
});

describe("checking", () => {
  it("checks the example list and announces the counts", () => {
    $("#example").click();
    expect(rows()).toHaveLength(12);
    expect($("#status").textContent).toBe("12 checked: 7 valid, 1 to check, 4 invalid.");
    expect($("#line-count").textContent).toBe("12 lines");
    expect(document.querySelector(".intro")).toBeNull();
  });

  it("waits for typing to pause before re-checking", () => {
    const input = byId("input", HTMLTextAreaElement);
    input.value = "AAA-1234";
    input.dispatchEvent(new Event("input"));
    expect(rows()).toHaveLength(0);
    vi.advanceTimersByTime(DEBOUNCE_MS);
    expect(rows()).toHaveLength(1);
  });

  it("shows the problem under an invalid line and marks the faulty part", () => {
    type("L1711OMH1973PLC019786");
    expect($(".row").dataset["verdict"]).toBe("invalid");
    expect($(".msg-error").textContent).toContain(
      'the letter "O" should probably be the digit "0"',
    );
    expect($(".id-faulty").textContent).toBe("1711O");
  });

  it("says what an LLPIN does not record instead of leaving blanks", () => {
    type("AAA-1234");
    expect($(".facts").textContent).toContain("Not in an LLPIN");
  });
});

describe("filters", () => {
  it("filters the list and disables filters with nothing in them", () => {
    type("AAA-1234\nAA-1");
    const filter = (name: string): HTMLButtonElement =>
      $(`[data-filter="${name}"]`) as HTMLButtonElement;
    expect(filter("warning").disabled).toBe(true);
    filter("invalid").click();
    expect(rows()).toHaveLength(1);
    expect(filter("invalid").getAttribute("aria-pressed")).toBe("true");
  });

  it("falls back to all when the active filter empties", () => {
    type("AA-1");
    ($('[data-filter="invalid"]') as HTMLButtonElement).click();
    type("AAA-1234");
    expect($('[data-filter="all"]').getAttribute("aria-pressed")).toBe("true");
    expect(rows()).toHaveLength(1);
  });
});

describe("export", () => {
  it("copies the cleaned list without repeats and confirms on the button", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    type("aaa1234\nAAA-1234\nL17110MH1973PLC019786");
    const button = $('[data-action="copy"]');
    button.click();
    await vi.waitFor(() => expect(button.textContent).toBe("Copied"));
    expect(writeText).toHaveBeenCalledWith("AAA-1234\nL17110MH1973PLC019786");
    vi.advanceTimersByTime(2000);
    expect(button.textContent).toBe("Copy clean list");
  });

  it("says so when the browser blocks copying", async () => {
    const writeText = vi.fn().mockRejectedValue(new Error("denied"));
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    type("AAA-1234");
    const button = $('[data-action="copy"]');
    button.click();
    await vi.waitFor(() => expect(button.textContent).toBe("Copy blocked by the browser"));
  });

  it("downloads a dated CSV", () => {
    const create = vi.fn(() => "blob:test");
    const revoke = vi.fn();
    Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke });
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => undefined);
    type("AAA-1234");
    $('[data-action="csv"]').click();
    expect(create).toHaveBeenCalledOnce();
    expect(click).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(10_000);
    expect(revoke).toHaveBeenCalledWith("blob:test");
    expect(csvFileName(FIXED_NOW)).toBe("cin-check-2026-12-01.csv");
  });
});

describe("clear and counts", () => {
  it("clears back to the empty page and focuses the input", () => {
    $("#example").click();
    $("#clear").click();
    expect(rows()).toHaveLength(0);
    expect(document.querySelector(".intro")).not.toBeNull();
    expect(document.activeElement).toBe(byId("input", HTMLTextAreaElement));
  });

  it("counts non-blank lines", () => {
    expect(lineCountText("")).toBe("Nothing pasted yet");
    expect(lineCountText("A\n\nB")).toBe("2 lines");
    expect(lineCountText("A")).toBe("1 line");
  });

  it("warns when a paste is longer than the limit", () => {
    type(Array.from({ length: 5003 }, () => "AAA-1234").join("\n"));
    expect($(".notice").textContent).toContain("3 more were left out");
  });

  it("fails loudly when the page is missing an element", () => {
    expect(() => byId("nope", HTMLElement)).toThrow("Missing #nope");
  });
});
