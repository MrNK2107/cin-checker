# Testing

Three layers, each run in CI on every push.

| Layer | Tool | Where | Runs in |
| ----- | ---- | ----- | ------- |
| Core logic | Vitest (Node) | `src/core/*.test.ts` | under 1 s |
| Page behaviour | Vitest + jsdom, against the real `index.html` | `src/ui/app.test.ts` | about 5 s |
| Code conventions | Vitest, reading the source tree | `src/quality/conventions.test.ts` | under 1 s |
| Real browser, laptop and phone | Playwright (Chromium, 1366×860 and Pixel 7) on the production build | `e2e/app.spec.ts` | about 15 s |
| Accessibility | axe-core, WCAG 2.0/2.1/2.2 A and AA, light and dark | `e2e/app.spec.ts` | (included above) |

```bash
npm test            # unit + UI + conventions
npm run coverage    # same, with coverage thresholds
npm run test:e2e    # builds, serves dist/, runs Playwright on both devices
```

## Numbers

| Measure | Value |
| ------- | ----- |
| Unit, page and convention tests | 168, all passing |
| End-to-end and accessibility tests | 18 (9 scenarios × laptop and phone), all passing |
| Statement coverage | 98.0% |
| Branch coverage | 92.8% |
| Function coverage | 99.1% |
| Line coverage | 99.4% |
| Enforced minimums | lines 90%, functions 90%, branches 85%, statements 90% |
| axe WCAG 2.2 AA violations | 0, light and dark, empty and full |

## What is covered

**Real identifiers.** Valid CINs are taken from annual reports and filings, not made up: Reliance
(`L17110MH1973PLC019786`), Bajaj Auto (`PN`), LMW (`TZ`), a Telangana company (`TG`), a foreign
subsidiary (`FTC`). If a rule ever rejects one of them, the test fails.

**Every error message, word for word, for the main cases.** Messages are the product here, so tests
assert the exact sentence, including the character position and the suggested fix.

| Case | Example | Expected |
| ---- | ------- | -------- |
| Bad listing character | `X17110…` | names "X", says L or U |
| Letter for a digit | `L1711O…` | "the 6th character is "O": the letter "O" should probably be the digit "0"" |
| Look-alike state | `…CG2014…`, `…TS2014…` | names the CIN code (`CT`, `TG`) |
| Unknown state | `…ZZ2014…` | "ZZ" is not one |
| Future / too-old year | `2099`, `1820` | "in the future", "before Indian company law began" |
| Unknown type | `XYZ` | "XYZ" is not one |
| Several mistakes at once | `X7220OKA2099…` | three messages, three faulty segments |
| Too short / too long | 20 or 22 characters | how many, and which part is the wrong length |
| Listed private company | `L…PTC…` | warning, not error |
| OPC before 2014 | `…2010OPC…` | warning |
| LLPIN shapes | `AA-1234`, `AAA-12345`, `A0A-1234`, `AA-A-1234` | which side, which character |
| FCRN, garbage | `F12345`, `hello there` | names what it looks like |

**Cleaning.** Labels (`CIN No.:`), quotes, spaces, non-breaking spaces, zero-width characters, en dashes,
lower case, hyphen-grouped CINs, compact LLPINs, and a deliberately tricky one: the LLPIN `CIN-1234`
must not have "CIN" stripped as a label.

**Whole pastes.** Line numbers survive blank lines; commas, semicolons, tabs and pipes split entries;
repeats point at their first line after cleaning (`aaa1234` repeats `AAA-1234`); 500 lines check in
under 250 ms; pastes over 5,000 entries are capped and the skipped count reported.

**CSV.** Quoting, UTF-8 BOM, CRLF, and formula-injection defusing (`=`, `+`, `-`, `@`).

**The page (jsdom).** The empty state decodes the showcase CIN; typing is debounced; invalid lines show
their message and mark the faulty segment; LLPIN facts say "Not in an LLPIN"; filters filter, disable
when empty and fall back to All when the active one empties; copy writes the cleaned, de-duplicated list
and handles a blocked clipboard; CSV download creates and later revokes its URL; Clear resets and
refocuses the input.

**The browser (Playwright, both devices).** First visit, mixed paste, tricky input, 500 lines rendered
and scrolled to the last row, filter plus CSV download, no horizontal scroll at phone width, a
keyboard-only flow, and axe with zero violations in light and dark, empty and full (with a breakdown
open).

## Bugs the tests caught during the build

| Test | Bug |
| ---- | --- |
| `clean` unit test | The label step ran before the quote step, so `"CIN: …"` kept its label |
| ESLint `no-irregular-whitespace` | Regexes contained literal invisible characters instead of `\u` escapes |
| Playwright keyboard test | Clear stayed disabled for 120 ms after typing, so Tab skipped it |
| `tsc` in the build | Test files used Node APIs without `@types/node` |

Details in [docs/AI_WORKFLOW.md](docs/AI_WORKFLOW.md).
