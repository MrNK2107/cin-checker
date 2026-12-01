/**
 * Enforces the rules in CODE_QUALITY.md by reading the source tree: every module states its job, every
 * export is documented, layers only import downwards, modules stay small, and risky patterns never appear.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();
const SRC = join(ROOT, "src");

/** Every .ts file under a directory, as paths relative to the project root with forward slashes. */
function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return walk(full);
    return name.endsWith(".ts") ? [relative(ROOT, full).split(sep).join("/")] : [];
  });
}

const all = walk(SRC);
const production = all.filter((file) => !file.endsWith(".test.ts"));
const read = (file: string): string => readFileSync(join(ROOT, file), "utf8");

/** Which layer a file is in. Core may not import UI; nothing may import the entry point. */
function layerOf(file: string): "core" | "ui" | "entry" | "quality" {
  if (file.startsWith("src/core/")) return "core";
  if (file.startsWith("src/ui/")) return "ui";
  if (file.startsWith("src/quality/")) return "quality";
  return "entry";
}

describe("module headers and docs", () => {
  it.each(all)("%s opens with a comment stating its job", (file) => {
    const firstCode = read(file).replace(/^\/\/ @vitest-environment \w+\n/, "");
    expect(firstCode.trimStart().startsWith("/**")).toBe(true);
  });

  it.each(production)("%s documents every export", (file) => {
    const lines = read(file).split("\n");
    const undocumented = lines
      .map((line, index) => ({ line, index }))
      .filter(({ line }) =>
        /^export (?:async )?(?:function|const|interface|type|class) /.test(line),
      )
      .filter(({ index }) => {
        const previous = lines
          .slice(0, index)
          .reverse()
          .find((candidate) => candidate.trim() !== "");
        return !previous?.trim().endsWith("*/");
      })
      .map(({ line }) => line.slice(0, 60));
    expect(undocumented).toEqual([]);
  });
});

describe("layers", () => {
  const imports = (file: string): string[] =>
    [...read(file).matchAll(/from "(\.[^"]+)"/g)].map((match) => match[1] ?? "");

  it.each(production.filter((file) => layerOf(file) === "core"))(
    "%s (core) imports no UI and touches no browser globals",
    (file) => {
      expect(imports(file).filter((path) => path.includes("ui/"))).toEqual([]);
      expect(read(file)).not.toMatch(/\b(?:document|window|navigator|localStorage)\./);
    },
  );

  it("nothing imports the entry point", () => {
    expect(all.filter((file) => /from "\.\.?\/main"/.test(read(file)))).toEqual([]);
  });
});

describe("hygiene", () => {
  it.each(production)("%s stays under 6.5 KB", (file) => {
    expect(statSync(join(ROOT, file)).size).toBeLessThan(6_656);
  });

  it.each(production)("%s has no unsafe or debugging patterns", (file) => {
    const source = read(file);
    expect(source).not.toMatch(/\.innerHTML\s*=|outerHTML\s*=|insertAdjacentHTML|document\.write/);
    expect(source).not.toMatch(/\beval\(|new Function\(/);
    expect(source).not.toMatch(/console\.log|debugger/);
    expect(source).not.toMatch(/:\s*any\b|as any\b|@ts-ignore|@ts-nocheck|eslint-disable/);
  });

  it("ships the required documents", () => {
    const docs = [
      "README.md",
      "CODE_QUALITY.md",
      "TESTING.md",
      "SECURITY.md",
      "ACCESSIBILITY.md",
      "DESIGN.md",
      "CONTRIBUTING.md",
      "docs/CIN_FORMAT.md",
      "docs/ARCHITECTURE.md",
      "docs/DEPLOYMENT.md",
      "docs/AI_WORKFLOW.md",
    ];
    expect(docs.filter((doc) => !statSync(join(ROOT, doc), { throwIfNoEntry: false }))).toEqual([]);
  });
});
