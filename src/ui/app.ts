/** Wires the page together: listens to the input, filters and buttons, and asks the view to redraw. */
import { type Batch, checkAll } from "../core/batch";
import { EXAMPLE_LIST } from "./examples";
import { cleanedList, copyText, downloadCsv } from "./export";
import { type Filter, FILTERS, matches } from "./filters";
import { render, type ViewElements } from "./view";

/** Everything the app touches on the page. */
export interface AppElements extends ViewElements {
  readonly input: HTMLTextAreaElement;
  readonly lineCount: HTMLElement;
  readonly example: HTMLButtonElement;
  readonly clear: HTMLButtonElement;
}

/** Waits this long after the last keystroke before re-checking, so typing stays smooth on 500 lines. */
export const DEBOUNCE_MS = 120;

/** Text for the line counter under the input. */
export function lineCountText(input: string): string {
  const lines = input.split(/\r\n|\r|\n/).filter((line) => line.trim() !== "").length;
  if (lines === 0) return "Nothing pasted yet";
  return lines === 1 ? "1 line" : `${lines.toLocaleString("en-IN")} lines`;
}

function isFilter(value: string | undefined): value is Filter {
  return FILTERS.some((filter) => filter === value);
}

/** Starts the app. `now` is passed in so tests can fix the date. */
export function startApp(elements: AppElements, now: () => Date = () => new Date()): void {
  let filter: Filter = "all";
  let batch: Batch = checkAll("", { currentYear: now().getFullYear() });
  let timer: ReturnType<typeof setTimeout> | undefined;

  const draw = (): void => render(elements, batch, filter, now().getFullYear());
  // Cheap controls update on every keystroke: if Clear waited for the debounce, someone who types and
  // presses Tab at once would skip straight past it while it was still disabled.
  const syncControls = (): void => {
    const text = elements.input.value;
    elements.lineCount.textContent = lineCountText(text);
    elements.clear.disabled = text.trim() === "";
  };
  const recheck = (): void => {
    batch = checkAll(elements.input.value, { currentYear: now().getFullYear() });
    if (filter !== "all" && !batch.results.some((result) => matches(filter, result)))
      filter = "all";
    syncControls();
    draw();
  };

  elements.input.addEventListener("input", () => {
    syncControls();
    clearTimeout(timer);
    timer = setTimeout(recheck, DEBOUNCE_MS);
  });
  elements.example.addEventListener("click", () => {
    elements.input.value = EXAMPLE_LIST;
    recheck();
  });
  elements.clear.addEventListener("click", () => {
    elements.input.value = "";
    recheck();
    elements.input.focus();
  });
  elements.toolbar.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target.closest("button") : null;
    if (!target) return;
    const chosen = target.dataset["filter"];
    if (isFilter(chosen)) {
      filter = chosen;
      draw();
      return;
    }
    const shown = batch.results.filter((result) => matches(filter, result));
    if (target.dataset["action"] === "csv") downloadCsv(shown, now());
    if (target.dataset["action"] === "copy") void confirmCopy(target, cleanedList(shown));
  });
  recheck();
}

/** Copies, then says so on the button for a moment, so the action is visibly confirmed. */
async function confirmCopy(button: HTMLButtonElement, text: string): Promise<void> {
  const copied = await copyText(text);
  const original = button.textContent;
  button.textContent = copied ? "Copied" : "Copy blocked by the browser";
  setTimeout(() => {
    button.textContent = original;
  }, 1600);
}
