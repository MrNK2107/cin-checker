/** Build and unit-test configuration. `base` is relative so the site works under any GitHub Pages path. */
import { type Plugin } from "vite";
import { defineConfig } from "vitest/config";

/**
 * The page's Content Security Policy: only its own scripts, styles and fonts, no network calls, no
 * plugins, no forms. GitHub Pages cannot send headers, so it goes in a meta tag.
 */
export const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "font-src 'self'",
  "img-src 'self' data:",
  "connect-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "object-src 'none'",
].join("; ");

/** Adds the CSP to the built page only: the dev server injects inline styles that it would block. */
function contentSecurityPolicy(): Plugin {
  return {
    name: "content-security-policy",
    apply: "build",
    transformIndexHtml: (html) =>
      html.replace(
        '<meta charset="utf-8" />',
        `<meta charset="utf-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`,
      ),
  };
}

export default defineConfig({
  base: "./",
  plugins: [contentSecurityPolicy()],
  build: { target: "es2022", sourcemap: true },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: ["src/**/*.test.ts", "src/main.ts"],
      thresholds: { lines: 90, functions: 90, branches: 85, statements: 90 },
    },
  },
});
