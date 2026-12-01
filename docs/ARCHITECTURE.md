# Architecture

## In one sentence

A pure function turns pasted text into a list of results; a thin UI layer draws those results; nothing
else exists.

```
 textarea ──input──▶ app.ts ──debounce 120 ms──▶ checkAll(text, {currentYear})        [core]
                       │                              │
                       │                     split ─▶ checkOne ×N ─▶ markDuplicates ─▶ summarise
                       │                                 │
                       │                     clean ─▶ standardForm ─▶ classify
                       │                                 ├─ company ─▶ checkCin ─▶ readSegment ×6 + crossChecks
                       │                                 ├─ llp     ─▶ checkLlpin
                       │                                 └─ unknown ─▶ FCRN / "neither" message
                       ▼
                    view.ts render(batch, filter) ─▶ filterBar, resultRow ×N, intro   [ui]
```

## Layers

| Layer | Directory | Job | May not |
| ----- | --------- | --- | ------- |
| Core | `src/core/` | Clean, classify, check and decode identifiers; count; build CSV | Import UI; touch `document`, `window` or `navigator` |
| Tables | `src/core/tables/` | State codes, look-alike codes, company types: data only | Contain logic |
| UI | `src/ui/` | Build DOM from results, handle events, export | Contain checking rules |
| Entry | `src/main.ts` | Load fonts and styles, find elements, start the app | Be imported by anything |

The rules are enforced by [`conventions.test.ts`](../src/quality/conventions.test.ts), not by trust.
Because the core has no browser dependency, all checking logic is tested in plain Node in milliseconds.

## Core modules

| Module | One job |
| ------ | ------- |
| [`types.ts`](../src/core/types.ts) | The result shapes shared by core and UI: `CheckResult`, `Issue`, `Segment`, `Details` |
| [`normalize.ts`](../src/core/normalize.ts) | Clean one token (labels, quotes, spaces, invisible characters, dashes, case) and record each change. Look-alike hints (`O`→`0`) |
| [`characters.ts`](../src/core/characters.ts) | Find and describe the first character of the wrong kind, with its position in the whole identifier |
| [`cin-segments.ts`](../src/core/cin-segments.ts) | The six-segment layout and one reader per segment, each returning a meaning or an error |
| [`cin-length.ts`](../src/core/cin-length.ts) | Explain a wrong-length CIN by anchoring on the middle (state, year, type) to find the short or long part |
| [`cin.ts`](../src/core/cin.ts) | Run all six readers (so two mistakes give two messages), then the cross-segment warnings |
| [`llpin.ts`](../src/core/llpin.ts) | LLPIN shape and character checks; the compact form `AAA1234` |
| [`check.ts`](../src/core/check.ts) | One token end to end: clean, standardise, classify, check, verdict |
| [`batch.ts`](../src/core/batch.ts) | Split a paste (lines, commas, tabs), cap at 5,000, mark repeats, count |
| [`csv.ts`](../src/core/csv.ts) | CSV export with quoting, a UTF-8 BOM and formula-injection protection |

## UI modules

| Module | One job |
| ------ | ------- |
| [`dom.ts`](../src/ui/dom.ts) | `h()` element builder: text only through `textContent` |
| [`anatomy.ts`](../src/ui/anatomy.ts) | The character-box breakdown, with the faulty character boxed |
| [`result-row.ts`](../src/ui/result-row.ts) | One result: verdict, coloured identifier, facts, messages, breakdown |
| [`filters.ts`](../src/ui/filters.ts) | Counts-as-filters bar, filter matching, the screen-reader announcement |
| [`view.ts`](../src/ui/view.ts) | Redraw the results side from `(batch, filter)`; the empty-page intro |
| [`export.ts`](../src/ui/export.ts) | CSV download and clipboard copy |
| [`examples.ts`](../src/ui/examples.ts) | The showcase CIN and the "Try an example" list |
| [`app.ts`](../src/ui/app.ts) | State (`batch`, `filter`), event wiring, debounce |

## Key decisions

**Report every error, not the first.** `checkCin` reads all six segments even after one fails, so
`X7220OKA2099PTC075612` reports three problems at once. Someone fixing a list should not have to fix,
re-paste and discover the next mistake.

**Errors vs warnings.** A format violation is an error (Invalid). A well-formed combination that should
never have been issued, such as a listed private company, is a warning (Check). Calling it invalid would
be a claim the format alone cannot support.

**Never auto-correct characters.** Cleaning removes noise (spaces, labels, quotes) but never turns `O`
into `0`. Guessing would turn a wrong CIN into a different, possibly real, company's CIN. The page
suggests the fix and leaves it to the person.

**Classify by shape.** Hyphens or 6–9 characters mean LLPIN; 15–27 characters, or `L`/`U` followed by
a digit, mean CIN. A CIN 1–6 characters off is still read as a CIN, so the message can say which part is
short instead of "unrecognised".

**Inject the clock.** `currentYear` is passed in, so "the year is in the future" is testable and the
tests do not break on 1 January.

**Debounce checking, not controls.** Checking waits 120 ms after typing stops; the line count and the
Clear button update on every keystroke (see [AI_WORKFLOW.md](AI_WORKFLOW.md), mistake 6).

**Render all rows.** 500 rows render quickly (the e2e test fills, checks and draws them well inside its 3 s limit). Virtual
scrolling would add complexity and break the browser's find-in-page. `content-visibility: auto` was tried
and removed: it left rows blank until scrolled to.

## Performance

| Measure | Value |
| ------- | ----- |
| Check 500 lines (core, Node) | 1.8 ms measured; the unit test asserts under 250 ms |
| Paste 500 lines to all rows visible (browser, e2e) | asserted under 3 s, including the 120 ms debounce |
| JavaScript | about 18 KB, 7.5 KB gzipped |
| CSS | about 19 KB, 4 KB gzipped |
| Network requests after load | none |
