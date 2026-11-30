import { expect, test } from "@playwright/test";
import { move, player, send, sq } from "./helpers.js";

test("two players trade links; mate ends the game", async ({ context }) => {
  const white = await player(context);
  await white.goto("/");
  await expect(white.getByRole("heading", { level: 1 })).toHaveText("Move 1 · White to move");
  await move(white, "f2", "f3");
  await expect(white.locator("#notice")).toContainText("Not sent yet");
  let link = await send(white);

  const black = await player(context);
  await black.goto(link);
  await expect(black.getByRole("heading", { level: 1 })).toHaveText("Move 1 · Black to move");
  await expect(black.locator("#last-move")).toHaveText("White played f3");
  await move(black, "e7", "e5");
  link = await send(black);

  await white.goto(link);
  await move(white, "g2", "g4");
  link = await send(white);

  await black.goto(link);
  await move(black, "d8", "h4");
  await expect(black.getByRole("heading", { level: 1 })).toHaveText("Checkmate. Black wins.");
  link = await send(black);
  await white.goto(link);
  await expect(white.getByRole("link", { name: "Start a new game" })).toBeVisible();
  await expect(white.locator(sq("e1"))).toHaveAttribute("data-check", "");
});

test("offer a draw with a move; the other player accepts", async ({ context }) => {
  const white = await player(context);
  await white.goto("/");
  await move(white, "e2", "e4");
  await white.getByLabel("Offer a draw with this move").check();
  const link = await send(white);
  const black = await player(context);
  await black.goto(link);
  await expect(black.locator("#notice")).toContainText("White offers a draw");
  await black.getByRole("button", { name: "Accept draw" }).click();
  await expect(black.getByRole("heading", { level: 1 })).toHaveText("Draw agreed.");
  const final = await send(black);
  await white.goto(final);
  await expect(white.getByRole("heading", { level: 1 })).toHaveText("Draw agreed.");
});

test("resign, take it back, resign for real", async ({ context }) => {
  const page = await player(context);
  await page.goto("/play?g=ABoAI");
  await page.getByRole("button", { name: "Resign" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Resign" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Black resigned. White wins.");
  await page.getByRole("button", { name: "Take back" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Move 1 · Black to move");
  await expect(page).toHaveURL(/g=ABoAI$/);
});

test("promotion asks which piece", async ({ context }) => {
  let page = await player(context);
  // 1. h4 g5 2. hxg5 h6 3. gxh6 Bg7 4. hxg7 Nf6: White can take the rook on h8 and promote.
  await page.goto("/");
  const line: [string, string][] = [["h2", "h4"], ["g7", "g5"], ["h4", "g5"], ["h7", "h6"], ["g5", "h6"], ["f8", "g7"],
    ["h6", "g7"], ["g8", "f6"]];
  for (const [from, to] of line) {
    await move(page, from, to);
    const link = await send(page);
    // Each link opens in a fresh tab, as from a chat. (The same tab would treat it as a reload.)
    await page.close();
    page = await player(context);
    await page.goto(link);
  }
  await move(page, "g7", "h8");
  await page.getByRole("dialog").getByRole("button", { name: "Knight" }).click();
  await expect(page.locator("#last-move")).toHaveText("White played gxh8=N");
});

test("keyboard: arrows and Enter make a move", async ({ context }) => {
  const page = await player(context);
  await page.goto("/");
  await page.locator(sq("e2")).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter");
  await expect(page.locator("#last-move")).toHaveText("White played e4");
});

test("a broken link shows an error, not a board", async ({ context }) => {
  const page = await player(context);
  await page.goto("/play?g=Azzz!");
  await expect(page.getByRole("alert")).toContainText("This link isn't a game");
  await expect(page.locator("#board")).toBeHidden();
});

test("the move list steps back through the game", async ({ context }) => {
  const page = await player(context);
  await page.goto("/play?g=AC8Vtp9jVFD8cDfvp8Abv7eBNh3oEI");
  await page.getByRole("button", { name: "White d4, move 3" }).click();
  await expect(page.locator("#notice")).toContainText("after d4");
  await expect(page.locator("#board")).toHaveAttribute("data-locked", "");
  await page.getByRole("button", { name: "Latest move" }).click();
  await expect(page.locator("#notice")).toBeHidden();
});
