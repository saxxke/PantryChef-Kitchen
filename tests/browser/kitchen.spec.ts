import { test, expect } from "@playwright/test";
test("pantry CRUD, filters, confirmation and persistence", async ({ page }) => {
  await page.goto("/#/pantry");
  await page.getByRole("button", { name: "Add ingredient" }).click();
  await page.getByLabel("Ingredient name").fill("Test mushrooms");
  await page.getByLabel("Quantity").fill("3");
  await page.getByRole("button", { name: "Save ingredient" }).click();
  await page.reload();
  await page
    .getByRole("textbox", { name: "Search ingredients" })
    .fill("mushrooms");
  await expect(page.getByText("Test mushrooms", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Edit Test mushrooms" }).click();
  await page.getByLabel("Quantity").fill("4");
  await page.getByRole("button", { name: "Save ingredient" }).click();
  await expect(page.getByText("4 piece", { exact: true })).toBeVisible();
  page.once("dialog", (d) => d.dismiss());
  await page.getByRole("button", { name: "Delete Test mushrooms" }).click();
  await expect(page.getByText("Test mushrooms", { exact: true })).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Delete Test mushrooms" }).click();
  await expect(page.getByText("Test mushrooms", { exact: true })).toHaveCount(
    0,
  );
});
test("generate, check ingredients, save, pin, reopen, view history", async ({
  page,
}) => {
  await page.goto("/#/generate");
  await page.getByLabel("Cuisine", { exact: true }).selectOption("Italian");
  await page.getByRole("button", { name: "Generate recipes" }).click();
  await page.getByRole("heading", { name: "Garden spinach pasta" }).click();
  await page.getByRole("checkbox").first().check();
  await page.getByRole("button", { name: "Save recipe", exact: true }).click();
  await page.getByRole("button", { name: "Pin recipe" }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "Unpin" })).toBeVisible();
  await page.getByRole("link", { name: "Saved recipes", exact: true }).click();
  await page.getByRole("button", { name: "Pinned", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Garden spinach pasta" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "History" }).click();
  await expect(
    page.getByRole("heading", { name: "Garden spinach pasta" }),
  ).toBeVisible();
});
test("sample scan permits review and persists confirmed items", async ({
  page,
}) => {
  await page.goto("/#/scanner");
  await page
    .getByLabel("Upload image")
    .setInputFiles("public/images/harvest.jpg");
  await page.getByRole("button", { name: "Run sample scan" }).click();
  await expect(page.getByText("DEMO SAMPLE", { exact: true })).toBeVisible();
  await page.getByLabel("Ingredient name").first().fill("Reviewed spinach");
  await page.getByRole("button", { name: "Confirm and add to pantry" }).click();
  await page.reload();
  await expect(
    page.getByText("Reviewed spinach", { exact: true }),
  ).toBeVisible();
});
test("dashboard imagery, mobile navigation and responsive pages", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Kitchen overview" }),
  ).toBeVisible();
  await expect(page.locator(".recipe-card")).toHaveCount(3);
  await expect
    .poll(() =>
      page
        .locator(".photo img")
        .evaluateAll((images) =>
          images.every((img) => (img as HTMLImageElement).naturalWidth > 0),
        ),
    )
    .toBe(true);
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      )
      .toBe(true);
  }
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page.getByRole("link", { name: "My pantry", exact: true }).click();
  await expect(page.getByRole("heading", { name: "My pantry" })).toBeVisible();
  for (const path of [
    "/pantry",
    "/scanner",
    "/generate",
    "/saved",
    "/recipe/spinach-pasta",
  ]) {
    await page.goto("/#" + path);
    await expect(page.locator("h1")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  expect(errors).toEqual([]);
});
