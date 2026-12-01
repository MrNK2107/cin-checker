import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";

/** Size and shape limits that keep every module small enough to read in one sitting. */
const sourceLimits = {
  "max-lines": ["error", { max: 150, skipBlankLines: true, skipComments: true }],
  "max-lines-per-function": ["error", { max: 60, skipBlankLines: true, skipComments: true }],
  complexity: ["error", 10],
  "max-depth": ["error", 3],
  "max-params": ["error", 4],
  "max-nested-callbacks": ["error", 3],
};

/** Correctness rules applied to every TypeScript file, tests included. */
const strictness = {
  eqeqeq: ["error", "always"],
  "no-console": ["error", { allow: ["error", "warn"] }],
  "no-warning-comments": ["error", { terms: ["todo", "fixme", "xxx", "hack"] }],
  "no-var": "error",
  "prefer-const": "error",
  "@typescript-eslint/no-explicit-any": "error",
  "@typescript-eslint/no-non-null-assertion": "error",
  "@typescript-eslint/consistent-type-imports": ["error", { fixStyle: "inline-type-imports" }],
  "@typescript-eslint/ban-ts-comment": "error",
};

export default tseslint.config(
  { ignores: ["dist/**", "coverage/**", "playwright-report/**", "test-results/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
  },
  { files: ["**/*.ts"], rules: strictness },
  {
    files: ["src/**/*.ts"],
    ignores: ["src/**/*.test.ts", "src/core/tables/**"],
    rules: sourceLimits,
  },
  {
    files: ["src/**/*.test.ts", "e2e/**/*.ts"],
    rules: { "max-lines": ["error", { max: 260, skipBlankLines: true, skipComments: true }] },
  },
);
