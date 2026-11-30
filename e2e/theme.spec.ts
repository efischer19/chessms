import { expect, test } from "@playwright/test";

test.use({ colorScheme: "light" });

test("the toggle switches theme, survives a reload, and can go back to the system", async ({ page }) => {
  await page.goto("/");
  const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const light = await bg();
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  expect(await bg()).not.toBe(light);
  expect(await page.evaluate(() => localStorage.getItem("chessms:theme"))).toBe("dark");
  await page.reload();
  expect(await bg()).not.toBe(light);
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  expect(await bg()).toBe(light);
  // Back to light on a light device means "follow the device" again.
  expect(await page.evaluate(() => localStorage.getItem("chessms:theme"))).toBeNull();
});
