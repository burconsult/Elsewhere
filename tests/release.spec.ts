import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";
import { worlds } from "../src/elsewhere/worlds";

test("the tucked-away catalogue reset cancels safely, clears the local run and restores from a backup", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const seed = await page.evaluate(async () => {
    const { createPassport, pressCopy } = await import(
      "/src/elsewhere/editions.ts" as string
    );
    const { worlds } = await import("/src/elsewhere/worlds.ts" as string);
    const pressed = pressCopy(
      createPassport([], "ABCDEF12"),
      worlds[0],
      () => 0.999,
    ).passport;
    localStorage.setItem("elsewhere-collected-v1", JSON.stringify(["island"]));
    localStorage.setItem("elsewhere-favorites-v1", JSON.stringify(["island"]));
    localStorage.setItem("elsewhere-atelier-v1", JSON.stringify(pressed));
    localStorage.setItem("elsewhere-atmosphere-v1", "haze");
    localStorage.setItem("elsewhere-sound-v1", "off");
    localStorage.setItem("elsewhere-effects-v1", "off");
    return pressed;
  });
  await page.reload();
  await expect(page.locator(".else-app")).toHaveAttribute(
    "data-atmosphere",
    "haze",
    { timeout: 15000 },
  );
  await page.getByRole("button", { name: "Your collection" }).click();
  const dialog = page.getByRole("dialog"),
    service = page.getByText("Catalogue maintenance", { exact: true });
  await expect(dialog).toContainText("01 OF 72");
  const reset = page.getByRole("button", {
    name: "Reset catalogue",
    exact: true,
  });
  await expect(reset).toHaveCount(0);
  await service.click();
  await reset.click();
  await expect(
    page.getByRole("button", { name: "Cancel", exact: true }),
  ).toBeFocused();
  await expect(dialog).toContainText("edition certificates and numbered runs");
  const a11y = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(
    a11y.violations.filter((v) =>
      ["serious", "critical"].includes(v.impact || ""),
    ),
  ).toEqual([]);
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(reset).toBeFocused();
  await expect(dialog).toContainText("01 OF 72");
  const download = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Export passport", exact: true })
    .click();
  const backup = await readFile((await (await download).path())!);
  expect(JSON.parse(backup.toString()).favorites).toEqual(["island"]);
  await reset.click();
  await page
    .getByRole("button", { name: "Yes, start over", exact: true })
    .click();
  await expect(dialog).toContainText("00 OF 72");
  await expect(service).toBeFocused();
  await expect(reset).toHaveCount(0);
  await expect(dialog.getByRole("status")).toContainText("Catalogue reset");
  const state = await page.evaluate(() => ({
    found: JSON.parse(localStorage.getItem("elsewhere-collected-v1")!),
    stars: JSON.parse(localStorage.getItem("elsewhere-favorites-v1")!),
    press: JSON.parse(localStorage.getItem("elsewhere-atelier-v1")!),
    mode: localStorage.getItem("elsewhere-atmosphere-v1"),
    sound: localStorage.getItem("elsewhere-sound-v1"),
    fx: localStorage.getItem("elsewhere-effects-v1"),
  }));
  expect(state).toMatchObject({
    found: [],
    stars: [],
    press: { total: 0, usage: { singular: 0 } },
    mode: "haze",
    sound: "off",
    fx: "off",
  });
  expect(state.press.id).not.toBe(seed.id);
  expect(state.press.copies).toEqual({});
  await page.locator('input[type="file"]').setInputFiles({
    name: "passport.json",
    mimeType: "application/json",
    buffer: backup,
  });
  await expect(dialog).toContainText("01 OF 72");
  await dialog.getByRole("button", { name: "Favorites 1" }).click();
  await dialog
    .getByRole("button", {
      name: "Open An island with no signal.",
      exact: true,
    })
    .click();
  await expect(page.locator(".else-copy-certificate")).toContainText(
    seed.copies.island.serial,
  );
});

test("the final receipt unlocks only on catalogue completion and downloads as a keepsake", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "Your collection" }).click();
  const dialog = page.getByRole("dialog");
  const save = dialog.getByRole("button", { name: "Save the final receipt" });
  const importPassport = async (ids: string[]) => {
    await dialog
      .locator('input[type="file"]')
      .setInputFiles({
        name: "passport.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify({ version: 1, collection: ids })),
      });
  };
  const ids = worlds.map((w) => w.id);
  await importPassport(ids.slice(0, -1));
  await expect(dialog).toContainText("71 OF 72");
  await expect(save).toHaveCount(0);
  await importPassport(ids.slice(-1));
  await expect(dialog).toContainText("72 OF 72");
  await expect(
    dialog.getByRole("heading", {
      name: "Permission to go nowhere.",
      exact: true,
    }),
  ).toBeVisible();
  const axe = await new AxeBuilder({ page })
    .include(".else-departure")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(
    axe.violations.filter((v) =>
      ["serious", "critical"].includes(v.impact || ""),
    ),
  ).toEqual([]);
  const download = page.waitForEvent("download");
  await save.click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("elsewhere-final-receipt.png");
  const png = await readFile((await file.path())!);
  expect(png.subarray(1, 4).toString()).toBe("PNG");
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 1500]);
  await expect(dialog).toContainText("72 OF 72");
  await page.keyboard.press("Escape");
  await page.reload();
  await page.getByRole("button", { name: "Your collection" }).click();
  await expect(save).toBeVisible();
});

test.describe("link previews", () => {
  test.use({ javaScriptEnabled: false });

  test("shares a public card and canonical URL without JavaScript", async ({
    page,
    request,
  }) => {
    const publicUrl = "https://elsewhere-machine.vercel.app/";
    const card = new URL("elsewhere-share.jpg", publicUrl);
    await page.goto("/");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      publicUrl,
    );
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
      "content",
      publicUrl,
    );
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      card.href,
    );
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      "content",
      "summary_large_image",
    );
    await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
      "content",
      card.href,
    );
    const image = await request.get(card.pathname);
    expect(image.ok()).toBe(true);
    expect(image.headers()["content-type"]).toContain("image/jpeg");
    expect((await image.body()).subarray(0, 3).toString("hex")).toBe("ffd8ff");
    const robots = await request.get("/robots.txt");
    expect(await robots.text()).toContain(`Sitemap: ${publicUrl}sitemap.xml`);
    const sitemap = await request.get("/sitemap.xml");
    expect(await sitemap.text()).toContain(`<loc>${publicUrl}</loc>`);
  });
});
