import { test, expect } from "@playwright/test";
import { matched } from "../../src/data/recipes";
test.beforeEach(async ({ page }) => {
  await page.route("**/api/health", (r) =>
    r.fulfill({ json: { mode: "Demo", status: "ok" } }),
  );
  await page.route("**/api/recipes/generate", (r) =>
    r.fulfill({
      json: {
        source: "Demo",
        recipes: matched(r.request().postDataJSON()).map((x) => ({
          ...x,
          id: crypto.randomUUID(),
          source: "Demo",
        })),
      },
    }),
  );
  await page.route("**/api/scan", (r) =>
    r.fulfill({
      json: {
        source: "Demo",
        ingredients: [
          { name: "Spinach", category: "Vegetables", confidence: "Unknown" },
        ],
      },
    }),
  );
});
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
  await expect(page.locator(".chip[aria-pressed=true]")).toHaveCount(0);
  await page.getByLabel("Your ingredients", { exact: true }).fill("spinach");
  await page.getByLabel("Cuisine", { exact: true }).selectOption("Italian");
  await page.getByRole("button", { name: "Generate recipes" }).click();
  await page.getByRole("heading", { name: "Garden spinach pasta" }).click();
  await expect(
    page.getByRole("link", { name: /Buy Pasta on Blinkit/ }),
  ).toHaveAttribute("href", "https://blinkit.com/s/?q=Pasta");
  await expect(page.getByText("Carbohydrates", { exact: true })).toBeVisible();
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
test("photo ingredients and optional pantry selection are scoped to the request", async ({
  page,
}) => {
  await page.goto("/#/generate");
  await expect(page.locator(".chip[aria-pressed=true]")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Add ingredients from photo" })
    .click();
  await page
    .getByLabel("Upload image")
    .setInputFiles("public/images/harvest.jpg");
  await page.getByRole("button", { name: "Run sample scan" }).click();
  await page.getByRole("button", { name: "Use these ingredients" }).click();
  await page.getByRole("button", { name: "Tomato", exact: true }).click();
  const sent = page.waitForRequest((r) =>
    r.url().endsWith("/api/recipes/generate"),
  );
  await page.getByRole("button", { name: "Generate recipes" }).click();
  const body = (await sent).postDataJSON();
  expect(body.pantry.map((i: { name: string }) => i.name).sort()).toEqual([
    "Spinach",
    "Tomato",
  ]);
  expect(body.allowMissing).toBe(true);
  await page.reload();
  await expect(page.locator(".chip[aria-pressed=true]")).toHaveCount(0);
});
test("equipment and recipe language switch remain available after saving", async ({
  page,
}) => {
  await page.route("**/api/health", (r) =>
    r.fulfill({ json: { mode: "Gemini", status: "ok" } }),
  );
  await page.route("**/api/recipes/translate", (r) => {
    const { recipe, language } = r.request().postDataJSON();
    return r.fulfill({
      json: {
        recipe: {
          ...recipe,
          language,
          steps: recipe.steps.map(() => "સામગ્રી તૈયાર કરો."),
          equipment: {
            cookware: ["વાસણ"],
            utensils: ["ચમચી"],
            serving: ["થાળી"],
          },
        },
      },
    });
  });
  await page.goto("/#/recipe/spinach-pasta");
  await expect(
    page.getByRole("heading", { name: "Cookware & crockery" }),
  ).toBeVisible();
  await page.getByLabel("Translate instructions").selectOption("Gujarati");
  await page
    .getByRole("button", { name: "Translate recipe", exact: true })
    .click();
  await expect(page.getByText("વાસણ", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Save recipe", exact: true }).click();
  await page.reload();
  await expect(page.getByText("વાસણ", { exact: true })).toBeVisible();
  const snapshot = await page.evaluate(async () => {
    const res = await fetch("/api/kitchen", {
      headers: {
        "X-Kitchen-Id": localStorage.getItem("pantrychef.kitchen.id")!,
      },
    });
    return res.json();
  });
  expect(snapshot.state.saved[0].language).toBe("Gujarati");
});
test("standalone scanner generates recipes directly from reviewed ingredients", async ({
  page,
}) => {
  await page.goto("/#/scanner");
  await expect(
    page.getByRole("heading", { name: "Fridge scanner", exact: true }),
  ).toBeVisible();
  const before = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("pantrychef.kitchen.v1") || "null"),
  );
  await page
    .getByLabel("Upload image")
    .setInputFiles("public/images/harvest.jpg");
  await page.getByRole("button", { name: "Run sample scan" }).click();
  await page.getByLabel("Ingredient name").fill("Spinach");
  const sent = page.waitForRequest((r) =>
    r.url().endsWith("/api/recipes/generate"),
  );
  await page
    .getByRole("button", { name: "Find recipes with these ingredients" })
    .click();
  expect(
    (await sent).postDataJSON().pantry.map((i: { name: string }) => i.name),
  ).toEqual(["Spinach"]);
  await expect(
    page.getByRole("heading", { name: "Your recipes", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Garden spinach pasta" }),
  ).toBeVisible();
  await expect(page.locator(".chip[aria-pressed=true]")).toHaveCount(0);
  const after = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("pantrychef.kitchen.v1") || "null"),
  );
  expect(after.pantry).toEqual(before.pantry);
});
test("Gemini recipe images load, are labeled and survive saving", async ({
  page,
}) => {
  const image = "/api/recipe-images/" + "a".repeat(64) + ".png";
  let calls = 0;
  await page.route("**/api/recipes/generate", (r) =>
    r.fulfill({
      json: {
        source: "Gemini",
        recipes: matched(r.request().postDataJSON())
          .slice(0, 1)
          .map((x) => ({
            ...x,
            id: "image-test",
            source: "Gemini",
            image: undefined,
          })),
      },
    }),
  );
  await page.route("**/api/recipes/image", (r) => {
    calls++;
    return r.fulfill({ json: { image } });
  });
  await page.route("**/api/recipe-images/*.png", (r) =>
    r.fulfill({ path: "public/images/pasta.jpg", contentType: "image/jpeg" }),
  );
  await page.goto("/#/generate");
  await page.getByLabel("Your ingredients", { exact: true }).fill("spinach");
  await page.getByLabel("Cuisine", { exact: true }).selectOption("Italian");
  await page
    .getByRole("button", { name: "Generate recipes", exact: true })
    .click();
  await expect(
    page.getByText("AI-generated serving suggestion", { exact: true }),
  ).toBeVisible();
  await expect
    .poll(() =>
      page
        .locator(".photo img")
        .evaluateAll(
          (imgs) =>
            imgs.length === 1 &&
            imgs.every((i) => (i as HTMLImageElement).naturalWidth > 0),
        ),
    )
    .toBe(true);
  await page.getByRole("button", { name: "Save Garden spinach pasta" }).click();
  await page.getByRole("link", { name: "Saved recipes", exact: true }).click();
  await page.reload();
  await expect(page.locator(".photo img")).toHaveAttribute("src", image);
  expect(calls).toBe(1);
});
test("Gemini recipes retain an illustrative image when generation fails", async ({
  page,
}) => {
  await page.route("**/api/recipes/generate", (r) =>
    r.fulfill({
      json: {
        source: "Gemini",
        recipes: matched(r.request().postDataJSON())
          .slice(0, 1)
          .map((x) => ({
            ...x,
            id: "fallback-image-test",
            source: "Gemini",
            image: undefined,
          })),
      },
    }),
  );
  await page.route("**/api/recipes/image", (r) =>
    r.fulfill({ status: 502, json: { error: "Image quota unavailable" } }),
  );
  await page.goto("/#/generate");
  await page.getByLabel("Your ingredients", { exact: true }).fill("spinach");
  await page.getByLabel("Cuisine", { exact: true }).selectOption("Italian");
  await page
    .getByRole("button", { name: "Generate recipes", exact: true })
    .click();
  await expect(
    page.getByText("Illustrative serving photo", { exact: true }),
  ).toBeVisible();
  await expect(page.locator(".photo img")).toHaveAttribute(
    "src",
    "/images/pasta.jpg",
  );
});
