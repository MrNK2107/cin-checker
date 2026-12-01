# How AI was used

The brief asks for AI to be used and for the process to be visible. This page is the short version;
the full, unedited Claude Code transcript is submitted alongside the repository.

## Tools

- **Claude Code** (CLI) for research, code, tests, documentation and screenshots.
- **Web search and fetch** inside Claude Code for the CIN format research.
- **Playwright** screenshots, read back by the model, as the design review loop.

## How the work was steered

1. **Research before code.** The format was looked up, not recalled, and sources were cross-checked
   against real CINs from annual reports. See [CIN_FORMAT.md](CIN_FORMAT.md).
2. **House rules from an earlier project.** The code-quality bar (lint limits, layer rules, convention
   tests, the documentation set) was taken from a previous project of mine and applied here, so "good
   code" was defined up front rather than judged afterwards.
3. **A design plan before any CSS.** Palette, type, layout and the one signature idea (character boxes)
   were written down first and checked against the brief and against generic AI-design defaults.
4. **Tests as the referee.** Real CINs from filings are fixtures; error messages are asserted word for
   word; Playwright runs the built page on a laptop and a phone with axe.
5. **Look at it.** Every visual change was screenshotted at 1366 px and 390 px, light and dark, and the
   screenshots were reviewed before moving on.

## Where the AI got it wrong, and how it was caught

| # | What went wrong | How it was caught | Fix |
| - | --------------- | ----------------- | --- |
| 1 | **The state-code list from memory was incomplete.** It had one code per state, so it would have rejected `PN` (Maharashtra, ROC Pune) and `TZ` (Tamil Nadu, ROC Coimbatore): real listed companies such as Bajaj Auto and LMW. | A source (caclubindia) mentioned `PN`; both codes were then confirmed by searching for real CINs in an NSE annual report and a BSE filing. | Both added with their ROC, and both CINs added as test fixtures. |
| 2 | **Sources disagreed on `FTC`**: "foreign subsidiary (private)" vs "branch office of a foreign company". Taking the first answer would have been wrong. | Reading the disagreeing source's own example: Coca-Cola India *Private Limited* is an Indian company, and branch offices get an FCRN, not a CIN. | `FTC` = subsidiary of a foreign company (private); the conflict is documented with a confidence level. |
| 3 | **Cleaning steps in the wrong order.** Labels were stripped before quotes, so `"CIN: L17…"` kept its label and failed. | The first unit-test run. | Quotes removed first; the reason is written next to the step list. |
| 4 | **Invisible characters written into the source.** The `​`, `﻿` and ` ` escapes in the cleaning regexes were written out as the actual invisible characters. They worked, but they were unreadable in review and would break on any re-save that normalised whitespace. A CIN checker whose job is to catch invisible characters had them in its own code. | ESLint `no-irregular-whitespace`. | Replaced with explicit `\u` escapes; the lint rule stays on. |
| 5 | **Rows painted blank.** `content-visibility: auto`, added for long-list speed, left rows unpainted until scrolled into view; a full-page screenshot showed a blank list after row 10. | Screenshot review. | Removed: 500 rows render fast without it. Recorded in DESIGN.md. |
| 6 | **Clear skipped by keyboard users.** Clear was enabled only when the debounced check ran, 120 ms after typing. Type and press Tab quickly, and focus jumped past it while it was still disabled. | The Playwright keyboard test. | Controls update on every keystroke; only checking is debounced. |
| 7 | **Facts misaligned.** In the facts grid each label and value were separate cells, so "Entity" and "Company" landed in different columns. | Screenshot review. | Each label/value pair wrapped in its own block. |
| 8 | **Missing Node types.** Tests used `node:fs` without `@types/node`; Vitest ran them, so it looked fine. | `tsc` in the build step. | Added `@types/node`. |
| 9 | **The example CIN broke mid-number on phones** (`L17110MH1973PLC01` / `9786`), because it was allowed to wrap anywhere. Unit and e2e tests passed: nothing overflowed, it just read badly. | Screenshot of the *deployed* site at phone width. | Font size now follows the screen width so the 21 characters always fit on one line; measured at 320 and 390 px. |
| 10 | **Verdict marks were blank white circles.** The circle was filled with `currentColor` and the glyph was set to white, so both were white. Every screenshot showed it, and it was missed twice. | A zoomed crop of the rows, made while checking a different change. | The fill comes from a `--verdict` variable instead of `currentColor`. |
| 11 | **A design fix broke contrast.** Replacing the left border with a row tint dropped the grey field labels to 4.25:1 on red rows, under the 4.5:1 AA minimum. | The axe test in Playwright, which failed in light mode only. | The faint-ink token was darkened from `#6B7385` to `#5D6577`. |

## What was deliberately not delegated to the AI's judgement

- **No auto-correction of characters.** The AI could easily "fix" `O` to `0`, but that could silently
  turn a typo into a different real company's number. The page suggests the fix and leaves it to the
  person.
- **No industry names for NIC codes.** Plausible-looking labels would be easy to generate and often
  wrong, because NIC 2004 and NIC 2008 codes overlap.
- **Rules with weak sources are documented as such**, with a confidence level, rather than presented
  as fact.
