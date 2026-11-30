import { expect, test } from "@playwright/test";
import { player, sq } from "./helpers.js";

test("keyboard only: select, move, send, take back", async ({ context }) => {
  const page = await player(context);
  await page.goto("/");
  // One tab stop for the whole board (roving tabindex).
  await expect(page.locator('#board [tabindex="0"]')).toHaveCount(1);
  await page.locator(sq("g1")).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#announce")).toContainText("white knight on g1 selected: 2 moves");
  await expect(page.locator(sq("f3"))).toHaveAttribute("aria-label", "f3, empty, can move here");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Enter");
  await expect(page.locator("#announce")).toContainText("White played Nf3");
  await expect(page.getByRole("button", { name: "Send move" })).toBeFocused();
  await expect(page.getByRole("grid")).toHaveAttribute("aria-readonly", "true");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Take back" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#board [tabindex=\"0\"]")).toBeFocused();
  await expect(page.getByRole("grid")).toHaveAttribute("aria-readonly", "false");
});

test("squares name their piece and state", async ({ context }) => {
  const page = await player(context);
  await page.goto("/play?g=AC8Vtp9jVFD8cDfvp8Abv7eBNh3oEI");
  await expect(page.getByRole("gridcell", { name: "e8, black king, in check" })).toBeVisible();
  await expect(page.getByRole("gridcell", { name: "d8, white rook, last move" })).toBeVisible();
  await expect(page.getByRole("grid", { name: "Chessboard" })).toBeVisible();
});

test("dialogs: the resign confirmation defaults to the safe choice", async ({ context }) => {
  const page = await player(context);
  await page.goto("/");
  await page.getByRole("button", { name: "Resign" }).click();
  await expect(page.getByRole("button", { name: "Keep playing" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Move 1 · White to move");
});
