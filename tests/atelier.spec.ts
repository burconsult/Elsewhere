import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await page.locator(".else-machine-canvas canvas").waitFor();
});
async function seedJapanese(page: Page) {
  return page.evaluate(async () => {
    const { createPassport, pressCopy } = await import(
        "/src/elsewhere/editions.ts" as string
      ),
      { worlds } = await import("/src/elsewhere/worlds.ts" as string);
    let p = createPassport([], "AABBCCDD");
    p = pressCopy(p, worlds[0], () => 0.98).passport;
    p = pressCopy(p, worlds[1], () => 0.9999).passport;
    localStorage.setItem(
      "elsewhere-collected-v1",
      JSON.stringify(["island", "saturn"]),
    );
    localStorage.setItem("elsewhere-atelier-v1", JSON.stringify(p));
    return p.copies.island.serial;
  });
}

test("confetti particles are real, bounded, pausable, and resume correctly", async ({
  page,
}) => {
  await page.getByRole("button", { name: "WTF mode", exact: true }).click();
  await page
    .getByRole("button", { name: "Launch confetti", exact: true })
    .click();
  await expect
    .poll(async () =>
      Number(
        (await page.locator(".else-confetti").getAttribute("data-particles")) ||
          0,
      ),
    )
    .toBeGreaterThan(0);
  expect(
    Number(await page.locator(".else-confetti").getAttribute("data-particles")),
  ).toBeLessThanOrEqual(
    (page.viewportSize()?.width || 1440) < 600 ? 500 : 1000,
  );
  await expect(page.locator(".else-celebration-toast")).toContainText(
    "Entirely deserved",
  );
  await page
    .getByRole("button", { name: "Pause particle effects", exact: true })
    .click();
  await expect(page.locator(".else-app")).toHaveAttribute(
    "data-effects",
    "paused",
  );
  await expect(page.locator(".else-confetti")).toHaveAttribute(
    "data-particles",
    "0",
  );
  await page.waitForTimeout(120);
  const frames = await page
    .locator(".else-ambient-particles")
    .getAttribute("data-frames");
  await page.waitForTimeout(150);
  expect(
    await page.locator(".else-ambient-particles").getAttribute("data-frames"),
  ).toBe(frames);
  await page
    .getByRole("button", { name: "Resume particle effects", exact: true })
    .click();
  await expect(page.locator(".else-ambient-particles")).toHaveAttribute(
    "data-running",
    "true",
  );
  await page.reload();
  await expect(page.locator(".else-app")).toHaveAttribute("data-effects", "on");
});

test("haze moves and live reduced-motion changes stop ambient effects", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Haze mode", exact: true }).click();
  const frames = await page
    .locator(".else-ambient-particles")
    .getAttribute("data-frames");
  await page.waitForTimeout(160);
  expect(
    await page.locator(".else-ambient-particles").getAttribute("data-frames"),
  ).not.toBe(frames);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".else-app")).toHaveAttribute(
    "data-effects",
    "paused",
  );
  await expect(
    page.getByRole("button", { name: "Pause particle effects", exact: true }),
  ).toContainText("REDUCED MOTION");
  await page
    .getByRole("button", { name: "Launch confetti", exact: true })
    .click();
  await expect(page.locator(".else-celebration-toast")).toContainText(
    "Quietly celebrated",
  );
  await expect(page.locator(".else-ambient-particles")).toHaveAttribute(
    "data-running",
    "false",
  );
});

test("all finishes can be freely inspected without awarding a collected copy", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "The edition desk" }).click();
  await expect(page.locator(".else-edition-card")).toHaveCount(6);
  await expect(page.getByRole("dialog")).toContainText("not the entire world");
  await page
    .locator(".else-edition-card.edition-japan")
    .getByRole("button", { name: "Inspect this finish" })
    .click();
  await expect(page.locator(".else-proof-notice")).toContainText(
    "not a collected copy",
  );
  await expect(page.locator(".else-japanese-title")).toHaveText(
    "電波の届かない島",
  );
  await expect(page.locator(".else-copy-certificate")).toContainText(
    "Immaculate",
  );
  const downloaded = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Keep the postcard", exact: true })
    .click();
  const file = await downloaded;
  expect(file.suggestedFilename()).toBe("elsewhere-island-japan-proof.png");
  const buffer = await readFile((await file.path())!);
  expect(buffer.readUInt32BE(16)).toBe(1200);
  await page.getByRole("button", { name: "Back to the desk" }).click();
  await expect(page.locator(".else-edition-card")).toHaveCount(6);
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "Your collection" }),
  ).toContainText("00/72");
});

test("owned special copies persist, filter by finish, and retain serials in passport exports", async ({
  page,
}) => {
  const serial = await seedJapanese(page);
  await page.reload();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Your collection" }).click();
  await expect(page.locator(".else-specimen")).toHaveCount(2);
  await page.getByLabel("Filter collection by finish").selectOption("japan");
  await expect(page.locator(".else-specimen")).toHaveCount(1);
  await expect(page.locator(".else-card-edition")).toContainText("日本語");
  await page
    .getByRole("button", {
      name: "Open An island with no signal.",
      exact: true,
    })
    .click();
  await expect(page.locator(".else-proof-notice")).toHaveCount(0);
  await expect(page.locator(".else-copy-certificate")).toContainText(serial);
  await expect(page.locator(".else-copy-certificate")).toContainText("01 / 12");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Your collection" }).click();
  const downloaded = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Export passport", exact: true })
    .click();
  const file = await downloaded,
    data = JSON.parse(await readFile((await file.path())!, "utf8"));
  expect(data.atelier.copies.island.serial).toBe(serial);
  expect(data.atelier.usage.singular).toBe(1);
  await page.locator("input[type=file]").setInputFiles({
    name: "passport.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(data)),
  });
  await expect(page.locator(".else-archive-notice")).toContainText(
    "Passport accepted",
  );
  await page.keyboard.press("Escape");
  await page.reload();
  await page.getByRole("button", { name: "Your collection" }).click();
  await page
    .getByRole("button", {
      name: "Open An island with no signal.",
      exact: true,
    })
    .click();
  await expect(page.locator(".else-copy-certificate")).toContainText(serial);
});

test("six physical finishes render different real 3D previews", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const images = await page.evaluate(async () => {
    const { getThumbnail } = await import(
        "/src/elsewhere/thumbnails.ts" as string
      ),
      { worlds } = await import("/src/elsewhere/worlds.ts" as string);
    const output = [];
    for (const edition of [
      "studio",
      "afterglow",
      "holographic",
      "auric",
      "japan",
      "singular",
    ])
      output.push(await getThumbnail(worlds[0], edition));
    return output;
  });
  expect(images.every((image) => image && image.length > 1500)).toBe(true);
  expect(new Set(images).size).toBe(6);
});

test("edition desk and singular proof are accessible and fit narrow screens", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "The edition desk" }).click();
  await expect(page.locator(".else-edition-card")).toHaveCount(6);
  let result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(
    result.violations.filter((v) =>
      ["serious", "critical"].includes(v.impact || ""),
    ),
  ).toEqual([]);
  await page
    .locator(".else-edition-card.edition-singular")
    .getByRole("button", { name: "Inspect this finish" })
    .click();
  await page.locator(".else-postcard-scene canvas").waitFor();
  result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(
    result.violations.filter((v) =>
      ["serious", "critical"].includes(v.impact || ""),
    ),
  ).toEqual([]);
  await page.setViewportSize({ width: 320, height: 720 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.keyboard.press("Escape");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
