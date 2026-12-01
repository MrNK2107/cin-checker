# Security

## Threat model

The page is static: HTML, CSS, one script and fonts, served from GitHub Pages. It has no server, no
accounts, no storage and makes no network requests after loading. The only untrusted input is **what a
person pastes**, and the only thing that leaves the page is **the CSV they download** or the text they
copy.

| Risk | Mitigation | Where |
| ---- | ---------- | ----- |
| Pasted text rendered as HTML (XSS) | Every piece of text is set with `textContent` through one builder, `h()`. There is no `innerHTML` anywhere, and a test fails the build if one appears. | [`dom.ts`](src/ui/dom.ts), [`conventions.test.ts`](src/quality/conventions.test.ts) |
| Injected or third-party scripts | Content Security Policy: `script-src 'self'`, `connect-src 'none'`, `object-src 'none'`, `base-uri 'none'`, `form-action 'none'`. Added to the built page as a meta tag (Pages cannot send headers). | [`vite.config.ts`](vite.config.ts) |
| Pasted data leaving the device | No network calls (`connect-src 'none'` enforces it), no analytics, fonts self-hosted, `referrer` set to `no-referrer`. | [`index.html`](index.html) |
| CSV formula injection (a cell like `=HYPERLINK(...)` running in Excel) | Any cell starting with `=`, `+`, `-`, `@`, tab or CR is prefixed with `'`. | [`csv.ts`](src/core/csv.ts), [`csv.test.ts`](src/core/csv.test.ts) |
| A huge paste freezing the tab | Checking is capped at 5,000 entries, with a notice saying how many were skipped. | [`batch.ts`](src/core/batch.ts) |
| Regular-expression denial of service | All patterns are anchored and linear; inputs are single tokens of bounded length after splitting. | [`normalize.ts`](src/core/normalize.ts), [`cin-length.ts`](src/core/cin-length.ts) |
| Vulnerable dependencies | No runtime JS dependencies. `npm audit` runs in CI. Dependabot keeps dev tools current. | [`.github/`](.github) |

## What the page does not protect against

It checks the *format* of a number. It cannot tell whether a well-formed CIN belongs to a real, active
company, and it never claims to. Anyone relying on a CIN for a legal or financial purpose should verify
it on the MCA portal; the page's footer says so.

## Reporting

Please open a GitHub issue, or for anything sensitive, contact the repository owner directly.
