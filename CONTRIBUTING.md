# Contributing

## Setup

```bash
npm install
npm run dev
```

Node 22 or later.

## Before every commit

```bash
npm run check       # format, lint, types, unit tests with coverage
npm run test:e2e    # browser tests on laptop and phone, incl. accessibility
```

Both run in CI and must pass.

## Common changes

### Add or correct a state code

1. Find a **real CIN** that uses it, in a filing or annual report. Do not add a code on the strength
   of a blog post alone.
2. Add one line to [`src/core/tables/states.ts`](src/core/tables/states.ts). If the state has more than
   one ROC, set `roc`.
3. Add the real CIN to the `real CINs` test in [`src/core/cin.test.ts`](src/core/cin.test.ts).
4. Update the table and sources in [`docs/CIN_FORMAT.md`](docs/CIN_FORMAT.md).

### Add a company type

One line in [`src/core/tables/company-types.ts`](src/core/tables/company-types.ts): set `isPrivate`
(used by the listed-private-company warning) and `since` if the type is newer than the oldest CINs.
Add a test and document it in `docs/CIN_FORMAT.md` with a confidence level.

### Change a message

Messages are asserted word for word in tests: update the test with the message. Keep them in the house
style: say exactly what is wrong, count positions from 1, suggest the likely fix, no apologies.

## Code rules

See [CODE_QUALITY.md](CODE_QUALITY.md). In short: one job per module, a header comment on every module
and a doc comment on every export, checking logic only in `src/core/`, text only through `h()`.
