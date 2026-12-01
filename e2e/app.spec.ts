/** The built page in a real browser: first visit, tricky input, 500 lines, phones, keyboard and WCAG checks. */
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const input = (page: Page) => page.getByLabel("Paste one per line");

async function axeViolations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  return results.violations.map((violation) => `${violation.id}: ${violation.help}`);
}

test("a first visit explains the format with the brief's CIN", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Check CINs and LLPINs");
  await expect(page.locator(".intro-id")).toHaveText("L17110MH1973PLC019786");
  await expect(page.locator(".intro .seg-name")).toHaveText([
    "Listing",
    "Industry (NIC)",
    "State",
    "Year",
    "Type",
    "Registration no.",
  ]);
});

test("pasting decodes every line and explains the bad ones", async ({ page }) => {
  await page.goto("/");
  await input(page).fill("L17110MH1973PLC019786\nAAA-1234\n\nL1711OMH1973PLC019786\nnot a number");
  await expect(page.locator(".row")).toHaveCount(4);
  const first = page.locator(".row").first();
  await expect(first).toContainText("Maharashtra (ROC Mumbai)");
  await expect(first).toContainText("1973");
  await expect(first).toContainText("Public limited company");
  await expect(page.locator(".row").nth(2)).toContainText(
    'the letter "O" should probably be the digit "0"',
  );
  await expect(page.locator(".row").nth(3)).toContainText("neither a CIN");
  await expect(page.locator(".row").nth(3).locator(".row-line")).toHaveText("5");
});

test("tricky input: labels, odd spacing, dashes, quotes and lower case are cleaned and noted", async ({
  page,
}) => {
  await page.goto("/");
  await input(page).fill('"CIN: l17110 mh1973 plc019786"\nAAA–1234\nU72200-KA-2014-PTC-075612');
  await expect(page.locator(".verdict-valid")).toHaveCount(3);
  await expect(page.locator(".msg-note").first()).toContainText("Removed the label");
});

test("500 lines check quickly and every row is shown", async ({ page }) => {
  await page.goto("/");
  const lines = Array.from({ length: 500 }, (_, index) =>
    index % 5 === 0
      ? `U72200KA2014PTC${String(index).padStart(6, "0")}`
      : `AAA-${String(index).padStart(4, "0")}`,
  );
  const started = Date.now();
  await input(page).fill(lines.join("\n"));
  await expect(page.locator(".row")).toHaveCount(500);
  expect(Date.now() - started).toBeLessThan(3000);
  await expect(page.locator("#status")).toHaveText(
    "500 checked: 500 valid, 0 to check, 0 invalid.",
  );
  await page.locator(".row").last().scrollIntoViewIfNeeded();
  await expect(page.locator(".row").last()).toBeVisible();
});

test("filters narrow the list and the CSV downloads", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Try an example" }).click();
  await page.getByRole("button", { name: /^Invalid/ }).click();
  await expect(page.locator(".row")).toHaveCount(4);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download CSV" }).click();
  expect((await download).suggestedFilename()).toMatch(/^cin-check-\d{4}-\d{2}-\d{2}\.csv$/);
});

test("the page never scrolls sideways", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Try an example" }).click();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("everything works from the keyboard", async ({ page }) => {
  await page.goto("/");
  await input(page).focus();
  await page.keyboard.type("AAA-1234");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Try an example" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Clear" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator(".row")).toHaveCount(0);
});

for (const scheme of ["light", "dark"] as const) {
  test(`no WCAG 2.2 AA violations in ${scheme} mode, empty and full`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/");
    expect(await axeViolations(page)).toEqual([]);
    await page.getByRole("button", { name: "Try an example" }).click();
    await page.locator(".row-invalid details summary").first().click();
    expect(await axeViolations(page)).toEqual([]);
  });
}
