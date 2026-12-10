import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";
import { departments, worlds } from "../src/elsewhere/worlds";

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
});
const insert = "Insert coin: A little time";
const pull = "Pull the lever";
const collect = "Pick up your escape";
async function startVend(page: Page) {
  await page.getByRole("button", { name: insert, exact: true }).click();
  await page.getByRole("button", { name: pull, exact: true }).click();
}
async function vendAndPickup(page: Page) {
  await startVend(page);
  await page.getByRole("button", { name: collect, exact: true }).click();
}
const total = worlds.length;

test("distinct artwork, mood controls, sound toggle, and responsive canvas", async ({
  page,
}) => {
  await expect(page).toHaveTitle(/elsewhere/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "A smallescapefrom reality.",
  );
  await expect(page.locator(".else-machine-canvas canvas")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Your collection" }),
  ).toContainText("00/72");
  await page
    .getByRole("button", { name: "Somewhere quiet", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Somewhere quiet", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("button", { name: "Surprise me", exact: true }),
  ).toHaveAttribute("aria-pressed", "false");
  const sound = page
    .locator(".else-effects-controls")
    .getByRole("button", { name: "Turn sound off" });
  await expect(sound).toHaveAttribute("aria-pressed", "true");
  await sound.click();
  await expect(
    page.getByRole("button", { name: "Turn sound on" }),
  ).toHaveAttribute("aria-pressed", "false");
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Turn sound on" }),
  ).toHaveAttribute("aria-pressed", "false");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("dispenses a place, saves a real PNG, persists it, and reopens the postcard", async ({
  page,
}) => {
  const trigger = page.getByRole("button", { name: insert });
  await startVend(page);
  await expect(trigger).toBeDisabled();
  await page.getByRole("button", { name: collect, exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(page.locator(".else-postcard-scene canvas")).toBeVisible();
  const title = await dialog.getByRole("heading").textContent();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Keep the postcard" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^elsewhere-\w+\.png$/);
  const buffer = await readFile((await file.path())!);
  expect(buffer.subarray(1, 4).toString()).toBe("PNG");
  expect(buffer.readUInt32BE(16)).toBe(1200);
  expect(buffer.readUInt32BE(20)).toBe(1500);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await page.reload();
  await page.getByRole("button", { name: "Your collection" }).click();
  await expect(page.getByRole("dialog")).toContainText("01 OF 72");
  await page
    .getByRole("button", { name: `Open ${title}`, exact: true })
    .click();
  await expect(page.getByRole("dialog").getByRole("heading")).toHaveText(
    title!,
  );
});

test("all 72 destinations dispense uniquely and complete all twelve cabinets", async ({
  page,
}) => {
  test.setTimeout(180000);
  await expect(page.locator(".else-machine-canvas canvas")).toBeVisible();
  await page.clock.install();
  const names = new Set<string>();
  await page.getByRole("button", { name: "Turn sound off" }).click();
  let lastCabinet = "";
  for (let i = 0; i < total; i++) {
    await startVend(page);
    await page.clock.fastForward(700);
    await page.getByRole("button", { name: collect, exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    const name = (await dialog.getByRole("heading").textContent())!;
    const cabinet = worlds.find((w) => w.name === name)!.department;
    if (worlds.some((w) => !names.has(w.name) && w.department !== lastCabinet))
      expect(cabinet, `draw ${i + 1}`).not.toBe(lastCabinet);
    names.add(name);
    lastCabinet = cabinet;
    if (i < total - 1) await page.keyboard.press("Escape");
  }
  expect(names.size).toBe(total);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Your collection" }).click();
  await expect(page.getByRole("dialog")).toContainText("72 OF 72");
  await expect(page.locator(".else-archive-seal")).toContainText(
    "12/12 CABINETS COMPLETE",
  );
});

test("a one-draw cabinet choice returns to shuffle without losing the mood", async ({
  page,
}) => {
  await page.getByLabel("Choose a cabinet").selectOption("familiar");
  await page
    .getByRole("button", { name: "Somewhere quiet", exact: true })
    .click();
  await vendAndPickup(page);
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("dialog").getByRole("heading")).toHaveText(
    /island|cabin|lake/,
  );
  await page.keyboard.press("Escape");
  await expect(page.getByLabel("Choose a cabinet")).toHaveValue("all");
  await expect(
    page.getByRole("button", { name: "Somewhere quiet" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".else-machine-caption")).not.toContainText(
    "THE FAMILIAR UNREAL",
  );
  const nextCaption = await page.locator(".else-machine-caption").textContent();
  await startVend(page);
  await expect(page.locator(".else-machine-caption")).toHaveText(nextCaption!);
  await page.getByRole("button", { name: collect, exact: true }).click();
  const nextName = await page
    .getByRole("dialog")
    .getByRole("heading")
    .textContent();
  const next = worlds.find((w) => w.name === nextName)!;
  expect(next.category).toBe("quiet");
  expect(next.department).not.toBe("familiar");
  await page.keyboard.press("Escape");
  await page.getByLabel("Choose a cabinet").selectOption("familiar");
  await page.getByRole("button", { name: "Next cabinet", exact: true }).click();
  await expect(page.getByLabel("Choose a cabinet")).toHaveValue("cosmic");
  await expect(page.locator(".else-machine-caption")).toContainText(
    "CELESTIAL NONSENSE",
  );
  await vendAndPickup(page);
  await expect(page.getByRole("dialog")).toBeVisible();
  const name = await page
    .getByRole("dialog")
    .getByRole("heading")
    .textContent();
  expect(
    worlds
      .filter((w) => w.department === "cosmic")
      .some((w) => w.name === name),
  ).toBe(true);
  await page.keyboard.press("Escape");
  await page.getByLabel("Choose a cabinet").selectOption("glitch");
  await page
    .getByRole("button", { name: "Somewhere quiet", exact: true })
    .click();
  await expect(page.getByRole("button", { name: insert })).toBeDisabled();
  await page
    .getByRole("button", { name: "Try a different kind of strange" })
    .click();
  await expect(page.getByRole("button", { name: insert })).toBeEnabled();
});

test("portrait fills the viewport width and keeps machine controls inside the stage", async ({
  page,
}) => {
  await expect(page.locator(".else-machine-canvas canvas")).toBeVisible();
  for (const viewport of [
    { width: 320, height: 650 },
    { width: 393, height: 852 },
    { width: 768, height: 1024 },
  ]) {
    await page.setViewportSize(viewport);
    await expect(page.locator(".else-sticker")).toBeHidden();
    await expect
      .poll(() =>
        page.evaluate(() => {
          const shell = document
            .querySelector(".else-machine-shell")!
            .getBoundingClientRect();
          const targets = [
            ...document.querySelectorAll<HTMLElement>(".else-machine-target"),
          ];
          const [slot, lever, pickup] = targets.map((t) =>
            t.getBoundingClientRect(),
          );
          return (
            Math.abs(shell.width - innerWidth) < 1 &&
            shell.top >= 0 &&
            shell.top < Math.max(180, innerHeight * 0.3) &&
            shell.height >= Math.min(innerWidth * 1.48, innerHeight - 172) &&
            targets.every((t) => t.style.left && t.style.top) &&
            [slot, lever, pickup].every(
              (r) =>
                r.left >= 0 &&
                r.right <= innerWidth &&
                r.top >= shell.top &&
                r.bottom <= shell.bottom,
            ) &&
            lever.left - pickup.left >= innerWidth * 0.21 &&
            document.documentElement.scrollWidth <= innerWidth
          );
        }),
      )
      .toBe(true);
  }
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(page.locator(".else-sticker")).toBeVisible();
});

test("all four atmospheres change the page, stay responsive, and persist", async ({
  page,
}) => {
  for (const mode of ["Day", "Dark", "Haze", "WTF"]) {
    await page
      .getByRole("button", { name: `${mode} mode`, exact: true })
      .click();
    await expect(page.locator(".else-app")).toHaveAttribute(
      "data-atmosphere",
      mode.toLowerCase(),
    );
    await expect(
      page.getByRole("button", { name: `${mode} mode`, exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.reload();
  await expect(page.locator(".else-app")).toHaveAttribute(
    "data-atmosphere",
    "wtf",
    { timeout: 15000 },
  );
  await expect(
    page.getByRole("button", { name: "WTF mode", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("archive searches all 72, filters cabinets, and paginates", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Your collection" }).click();
  await expect(page.locator(".else-specimen")).toHaveCount(24);
  await page
    .getByRole("button", { name: "Unpack 24 more curiosities" })
    .click();
  await expect(page.locator(".else-specimen")).toHaveCount(48);
  await page
    .getByRole("searchbox", { name: "Search the collection" })
    .fill("cheese");
  await expect(page.locator(".else-specimen")).toHaveCount(1);
  await expect(page.locator(".else-specimen")).toContainText(
    "A cathedral of extremely good cheese.",
  );
  await page.getByRole("button", { name: "Clear search", exact: true }).click();
  await page
    .getByLabel("Filter collection by cabinet")
    .selectOption("creatures");
  await expect(page.locator(".else-specimen")).toHaveCount(6);
  await expect(page.locator(".else-specimen").first()).toContainText(
    "A snail with an entire world to see.",
  );
  await page
    .getByRole("searchbox", { name: "Search the collection" })
    .fill("impossiblenomatchxyz");
  await expect(page.locator(".else-archive-empty")).toBeVisible();
  await page
    .getByRole("button", { name: "Show all the possibilities" })
    .click();
  await expect(page.locator(".else-specimen")).toHaveCount(24);
});

test("favorites, miniature controls, and collection passport work", async ({
  page,
}) => {
  await vendAndPickup(page);
  await expect(page.getByRole("dialog")).toBeVisible();
  await page
    .getByRole("button", { name: "Favorite this place", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Unfavorite this place", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page
    .getByRole("button", { name: "Rotate miniature left", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Rotate miniature right", exact: true })
    .click();
  await page.getByRole("button", { name: "Defy gravity", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Gravity restored?", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page
    .getByRole("button", { name: "Play miniature rotation", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Pause miniature rotation", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page
    .getByRole("button", { name: "Pause miniature rotation", exact: true })
    .click();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Your collection" }).click();
  await page.getByRole("button", { name: "Favorites 1", exact: true }).click();
  await expect(page.locator(".else-specimen")).toHaveCount(1);
  const downloaded = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Export passport", exact: true })
    .click();
  const file = await downloaded;
  expect(file.suggestedFilename()).toBe("elsewhere-passport.json");
  const data = JSON.parse(await readFile((await file.path())!, "utf8"));
  expect(data.collection).toHaveLength(1);
  await page.locator("input[type=file]").setInputFiles({
    name: "passport.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({
        version: 1,
        collection: ["island", "cheese", "frog"],
      }),
    ),
  });
  await expect(page.locator(".else-archive-notice")).toContainText(
    "Passport accepted",
  );
  await page.locator("input[type=file]").setInputFiles({
    name: "bad.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"collection":["not-a-place"]}'),
  });
  await expect(page.locator(".else-archive-notice")).toContainText(
    "Nothing was changed",
  );
  await page.getByText("Catalogue maintenance", { exact: true }).click();
  await page
    .getByRole("button", { name: "Reset catalogue", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Cancel", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.locator(".else-archive-seal strong")).not.toHaveText("00");
  await page
    .getByRole("button", { name: "Reset catalogue", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Yes, start over", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toContainText("00 OF 72");
});

test("the footer links to GitHub and its management note restores focus on close", async ({
  page,
}) => {
  const source = page.getByRole("link", {
    name: "Source on GitHub (opens in a new tab)",
  });
  await expect(source).toBeVisible();
  await expect(source).toHaveAttribute(
    "href",
    "https://github.com/burconsult/Elsewhere",
  );
  await expect(source).toHaveAttribute("target", "_blank");
  await expect(source).toHaveAttribute("rel", /\bnoopener\b/);
  const trigger = page.getByRole("button", {
    name: "A note from the management",
  });
  await trigger.click();
  const close = page.getByRole("button", { name: "Close window" });
  await expect(close).toBeFocused();
  await expect(page.getByRole("dialog")).toContainText(
    "Procedural 3D, not AI-generated",
  );
  await page.keyboard.press("Tab");
  await expect(close).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(close).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
});

test("all atmosphere homepages and the postcard are accessible", async ({
  page,
}) => {
  test.setTimeout(60000);
  await expect(page.locator(".else-machine-canvas canvas")).toBeVisible();
  for (const mode of ["Day", "Dark", "Haze", "WTF"]) {
    await page
      .getByRole("button", { name: `${mode} mode`, exact: true })
      .click();
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(
      result.violations.filter((v) =>
        ["serious", "critical"].includes(v.impact || ""),
      ),
    ).toEqual([]);
  }
  await vendAndPickup(page);
  await expect(page.getByRole("dialog")).toBeVisible();
  let result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(
    result.violations.filter((v) =>
      ["serious", "critical"].includes(v.impact || ""),
    ),
  ).toEqual([]);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Your collection" }).click();
  await expect(page.locator(".else-specimen")).toHaveCount(1);
  result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(
    result.violations.filter((v) =>
      ["serious", "critical"].includes(v.impact || ""),
    ),
  ).toEqual([]);
});

test("all core controls work without WebGL, and malformed storage cannot break the artwork", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      type: string,
      ...args: unknown[]
    ) {
      if (type.startsWith("webgl") || type === "experimental-webgl")
        return null;
      return original.apply(this, [type, ...args] as Parameters<
        typeof original
      >);
    } as typeof original;
    localStorage.setItem("elsewhere-collected-v1", '{"not":"an array"}');
  });
  await page.reload();
  await expect(page.locator(".else-machine-fallback")).toBeVisible();
  await page.getByRole("button", { name: "Your collection" }).click();
  await expect(page.getByRole("dialog")).toContainText("00 OF 72");
  await page.keyboard.press("Escape");
  await vendAndPickup(page);
  await expect(page.getByRole("dialog")).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Keep the postcard" }).click();
  expect((await download).suggestedFilename()).toMatch(/\.png$/);
});

test("every specimen has unique, finite, bounded 3D geometry", async ({
  page,
}) => {
  const expectedIds = worlds.map((w) => w.id);
  expect(expectedIds).toHaveLength(72);
  expect(departments).toHaveLength(12);
  const results = await page.evaluate(async (ids) => {
    const { makeWorld } = await import(
        "/src/elsewhere/sculptures.ts" as string
      ),
      T = await import("/node_modules/three/build/three.module.js" as string);
    const { seatedHeight, displayFootprint } = await import(
      "/src/elsewhere/specimenDisplay.ts" as string
    );
    const { applyFinish } = await import(
      "/src/elsewhere/finishes.ts" as string
    );
    return ids.map((id) => {
      const model = makeWorld(id),
        box = new T.Box3().setFromObject(model),
        size = box.getSize(new T.Vector3());
      let meshes = 0,
        vertices = 0;
      model.traverse(
        (obj: {
          isMesh?: boolean;
          geometry?: { attributes: { position: { count: number } } };
        }) => {
          if (obj.isMesh) {
            meshes++;
            vertices += obj.geometry!.attributes.position.count;
          }
        },
      );
      const scale = 0.79,
        floor = 0.977;
      const bottom = displayFootprint(model).bottom;
      const rest = seatedHeight(floor, bottom, scale) + box.min.y * scale;
      const special = applyFinish(makeWorld(id), "japan");
      const editionBottom = new T.Box3().setFromObject(special).min.y;
      return {
        id,
        rest,
        floor,
        editionContact: Math.abs(editionBottom - special.userData.supportY),
        meshes,
        vertices,
        max: Math.max(size.x, size.y, size.z),
        min: Math.min(size.x, size.y, size.z),
      };
    });
  }, expectedIds);
  for (const result of results) {
    expect(result.meshes, result.id).toBeGreaterThan(1);
    expect(result.vertices, result.id).toBeGreaterThan(50);
    expect(result.max, result.id).toBeCloseTo(0.83, 2);
    expect(result.min, result.id).toBeGreaterThan(0);
    expect(result.rest, result.id).toBeCloseTo(result.floor, 5);
    expect(result.editionContact, result.id).toBeLessThan(0.00001);
  }
});

test("legacy collections survive, duplicates are removed, and system dark mode is respected", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.evaluate(() => {
    localStorage.setItem(
      "elsewhere-collected-v1",
      JSON.stringify([
        "island",
        "saturn",
        "cabin",
        "moon",
        "garden",
        "lake",
        "island",
        "not-real",
      ]),
    );
    localStorage.setItem("elsewhere-atmosphere-v1", "not-a-theme");
  });
  await page.reload();
  await expect(page.locator(".else-app")).toHaveAttribute(
    "data-atmosphere",
    "dark",
    { timeout: 15000 },
  );
  await expect(
    page.getByRole("button", { name: "Your collection" }),
  ).toContainText("06/72");
  await page.getByRole("button", { name: "Your collection" }).click();
  await expect(page.locator(".else-specimen")).toHaveCount(6);
});
