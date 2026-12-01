# Code quality

The rules the code is held to, and the tool that enforces each one. None rely on convention alone: each
is a lint rule, a compiler flag or a test, and all of them run in CI on every push.

## At a glance

| Measure | Value |
| ------- | ----- |
| Production modules | 21, largest 94 code lines / 4.6 KB |
| Functions | at most 60 lines, cyclomatic complexity at most 10 |
| `any`, `@ts-ignore`, non-null `!` | none |
| `eslint-disable`, TODO / FIXME | none |
| ESLint warnings allowed | 0 |
| Modules without a header comment | 0, checked by a test |
| Exports without a doc comment | 0, checked by a test |
| Runtime dependencies | 2 (self-hosted fonts); no JS libraries |

## Limits enforced by lint

From [`eslint.config.js`](eslint.config.js), run with `--max-warnings=0`:

| Rule | Limit |
| ---- | ----- |
| `max-lines` | 150 code lines per production module |
| `max-lines-per-function` | 60 |
| `complexity` | 10 |
| `max-depth` | 3 |
| `max-params` | 4 |
| `max-nested-callbacks` | 3 |
| `no-explicit-any`, `no-non-null-assertion`, `ban-ts-comment` | forbidden |
| `consistent-type-imports` | type-only imports are marked |
| `eqeqeq`, `prefer-const`, `no-var` | required |
| `no-console` | only `console.error` / `console.warn` |
| `no-warning-comments` | no TODO, FIXME, XXX or HACK |
| `no-irregular-whitespace` | on, including in strings and regexes (this caught a real bug; see [AI_WORKFLOW.md](docs/AI_WORKFLOW.md)) |

TypeScript runs `strict` plus `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`,
`noImplicitOverride`, `noImplicitReturns`, `noUnusedLocals` and `verbatimModuleSyntax`
([`tsconfig.json`](tsconfig.json)). `noUncheckedIndexedAccess` matters here: every table lookup
(`STATE_CODES[code]`) is typed as possibly undefined, so an unknown code cannot slip through as a crash.

Prettier formats everything; CI fails on a difference.

## Rules enforced by tests

[`src/quality/conventions.test.ts`](src/quality/conventions.test.ts) reads the source tree and fails unless:

- every module opens with a `/** … */` comment stating its one job;
- every exported function, constant, interface and type has a doc comment;
- `src/core/` imports nothing from `src/ui/` and never touches `document`, `window`, `navigator` or
  storage, so the core stays testable without a browser;
- nothing imports the entry point;
- every production module is under 6.5 KB;
- no module uses `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval`,
  `new Function`, `console.log`, `debugger`, `any`, `@ts-ignore` or `eslint-disable`;
- every required document exists.

## Design principles, with the files that apply them

| Principle | How | Where |
| --------- | --- | ----- |
| Single responsibility | One job per module, stated in its first line. Each CIN segment has its own reader. | [`cin-segments.ts`](src/core/cin-segments.ts), [`cin-length.ts`](src/core/cin-length.ts) |
| Open/closed | State codes, look-alikes and company types are tables. Adding `LA` or a new type is one line; no logic changes. | [`states.ts`](src/core/tables/states.ts), [`company-types.ts`](src/core/tables/company-types.ts) |
| Pure core | `checkAll` is a function of `(text, {currentYear})`. No I/O, no globals, no randomness. | [`batch.ts`](src/core/batch.ts), [`check.ts`](src/core/check.ts) |
| Dependency inversion | The clock is passed in (`now`, `currentYear`), so tests fix the date. | [`app.ts`](src/ui/app.ts), [`cin-segments.ts`](src/core/cin-segments.ts) |
| Expected failures are values | A bad segment returns `{ ok: false, error }`, not an exception. Errors only throw for programmer mistakes (a missing page element). | [`cin-segments.ts`](src/core/cin-segments.ts), [`dom.ts`](src/ui/dom.ts) |
| One source of truth | `KINDS`, `VERDICTS`, `SEGMENT_KEYS`, `FILTERS` are `as const` arrays that give both the type and the runtime list. | [`types.ts`](src/core/types.ts), [`filters.ts`](src/ui/filters.ts) |
| Safe by construction | The DOM builder only ever sets `textContent`; there is no code path that renders pasted text as HTML. | [`dom.ts`](src/ui/dom.ts) |
| Named constants | `CIN_LENGTH`, `EARLIEST_YEAR`, `MAX_ENTRIES`, `DEBOUNCE_MS`, each with its reason in a comment. | throughout |

## Workflow

```bash
npm run check      # prettier --check, eslint, tsc, vitest with coverage thresholds
npm run test:e2e   # build, then Playwright on laptop and phone, incl. axe
```

Coverage thresholds (lines 90, functions 90, branches 85) are enforced by Vitest; the run fails below
them. See [TESTING.md](TESTING.md).
