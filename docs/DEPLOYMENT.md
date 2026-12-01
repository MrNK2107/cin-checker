# Deployment

The site is static and deploys to **GitHub Pages** through GitHub Actions.

## How it works

1. A push to `main` runs [`ci.yml`](../.github/workflows/ci.yml): audit, format, lint, typecheck, unit
   tests with coverage, then Playwright on laptop and phone.
2. If CI passes, [`deploy.yml`](../.github/workflows/deploy.yml) builds `dist/` and publishes it with
   `actions/deploy-pages`.
3. The site appears at `https://<owner>.github.io/cin-checker/`.

`vite.config.ts` sets `base: "./"`, so asset paths are relative and the build works under any sub-path,
and on any other static host, unchanged.

## One-time setup

In the repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## Other hosts

`npm run build` produces a self-contained `dist/` folder. It can be dropped onto Netlify, Vercel,
Cloudflare Pages or any static server. On a host that can send headers, send the CSP from
[`vite.config.ts`](../vite.config.ts) as a real `Content-Security-Policy` header too.

## Checking a deployment

```bash
npx playwright test --config playwright.config.ts   # against a local build
```

Then open the live URL on a phone and paste a few lines, including a wrong one.
