import type { BrowserContext, Page } from "@playwright/test";

/** Squares by name, as the board's data-sq numbers them (a1 = 0). */
export const sq = (name: string): string =>
  `[data-sq="${(Number(name[1]) - 1) * 8 + "abcdefgh".indexOf(name[0] ?? "")}"]`;

/** Taps a piece, then its destination. */
export async function move(page: Page, from: string, to: string): Promise<void> {
  await page.locator(sq(from)).click();
  await page.locator(sq(to)).click();
}

/**
 * Sends the pending move and returns the link that would go to the chat.
 * Web Share is removed in these tests, so the page falls back to copying.
 */
export async function send(page: Page): Promise<string> {
  await page.getByRole("button", { name: /^Send/ }).click();
  await page.locator(".tip", { hasText: "copied" }).waitFor();
  const text = await page.evaluate(() => navigator.clipboard.readText());
  const url = text.split(/\s/).pop() ?? "";
  if (!url.includes("/play?g=")) throw new Error(`no link in "${text}"`);
  return url;
}

/** A page with clipboard access and no Web Share, like a desktop browser. */
export async function player(context: BrowserContext): Promise<Page> {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const page = await context.newPage();
  await page.addInitScript(() => {
    // Removing it makes the app use its copy fallback, which tests can read.
    delete (Navigator.prototype as { share?: unknown }).share;
  });
  page.on("pageerror", (e) => { throw e; });
  return page;
}
