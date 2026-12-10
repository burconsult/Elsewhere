import { expect, test } from "@playwright/test";
import type { CDPSession, Locator, Page } from "@playwright/test";
import { worlds } from "../src/elsewhere/worlds";

const coin = (page: Page) =>
  page.getByRole("button", { name: "Insert coin: A little time", exact: true });
const lever = (page: Page) =>
  page.getByRole("button", { name: "Pull the lever", exact: true });
const slot = (page: Page) =>
  page.getByRole("button", {
    name: "Insert a coin into the slot",
    exact: true,
  });
const pickup = (page: Page) =>
  page.getByRole("button", { name: "Pick up your escape", exact: true });
async function center(locator: Locator) {
  const box = (await locator.boundingBox())!;
  return {
    x: Math.round(box.x + box.width / 2),
    y: Math.round(box.y + box.height / 2),
  };
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(".else-machine-canvas canvas")).toBeVisible({
    timeout: 15000,
  });
});

test("real mouse and touch gestures move an actual shelf specimen to the collection tray", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(45000);
  const app = page.locator(".else-app"),
    model = page.locator(".else-machine-canvas");
  await page.getByLabel("Choose a cabinet").selectOption("familiar");
  await expect(lever(page)).toBeDisabled();
  await page.evaluate(() => {
    document
      .querySelector("button.else-time-token")
      ?.scrollIntoView({ block: "center", behavior: "instant" });
  });
  const start = await center(coin(page));
  let touch: CDPSession | undefined;
  if (isMobile) {
    touch = await page.context().newCDPSession(page);
    const above = (await center(slot(page))).y < start.y;
    const edge = above ? 10 : await page.evaluate(() => innerHeight - 10);
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ ...start, id: 1 }],
    });
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [
        { x: start.x + 28, y: start.y + (above ? -28 : 28), id: 1 },
      ],
    });
    await expect(page.locator(".else-flying-token")).toBeVisible();
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: start.x + 65, y: edge, id: 1 }],
    });
    await expect
      .poll(async () => {
        const y = (await center(slot(page))).y;
        return above ? y - edge : edge - y;
      })
      .toBeGreaterThan(90);
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ ...(await center(slot(page))), id: 1 }],
    });
    await expect(slot(page)).toHaveClass(/is-over/);
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  } else {
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x + 20, start.y - 20, { steps: 2 });
    await expect(page.locator(".else-flying-token")).toBeVisible();
    const target = await center(slot(page));
    await page.mouse.move(target.x, target.y, { steps: 9 });
    await expect(slot(page)).toHaveClass(/is-over/);
    await page.mouse.up();
  }
  await expect(app).toHaveAttribute("data-vending", "credited");
  await expect(
    page.getByRole("button", { name: "Your collection" }),
  ).toContainText("00/72");
  await lever(page).scrollIntoViewIfNeeded();
  const grip = await center(lever(page));
  if (touch) {
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ ...grip, id: 2 }],
    });
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: grip.x, y: grip.y + 58, id: 2 }],
    });
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  } else {
    await page.mouse.move(grip.x, grip.y);
    await page.mouse.down();
    await page.mouse.move(grip.x + 4, grip.y + 62, { steps: 6 });
    await page.mouse.up();
  }
  await expect(app).toHaveAttribute("data-vending", "tray");
  await expect(model).toHaveAttribute(
    "data-released-specimen",
    /^(island|saturn|cabin|moon|garden|lake)$/,
  );
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const id = await model.getAttribute("data-released-specimen");
  await pickup(page).click();
  await expect(page.getByRole("dialog").getByRole("heading")).toHaveText(
    worlds.find((world) => world.id === id)!.name,
  );
  await page.keyboard.press("Escape");
  await expect(app).toHaveAttribute("data-vending", "idle");
  await expect(coin(page)).toBeFocused();
  await expect(
    page.getByRole("button", { name: "Your collection" }),
  ).toContainText("01/72");
});

test("a missed coin drop returns it, unused credit can be returned, and keyboard pickup restores focus", async ({
  page,
}) => {
  const app = page.locator(".else-app");
  await coin(page).scrollIntoViewIfNeeded();
  const token = await center(coin(page));
  await page.mouse.move(token.x, token.y);
  await page.mouse.down();
  await page.mouse.move(token.x + 72, token.y - 36, { steps: 4 });
  await page.mouse.up();
  await expect(app).toHaveAttribute("data-vending", "idle");
  await expect(page.locator(".else-flying-token")).toHaveCount(0);
  await coin(page).focus();
  await page.keyboard.press("Enter");
  await expect(lever(page)).toBeFocused();
  await expect(lever(page)).toBeEnabled();
  await page.getByRole("button", { name: "Return coin", exact: true }).click();
  await expect(app).toHaveAttribute("data-vending", "idle");
  await expect(lever(page)).toBeDisabled();
  await expect(coin(page)).toBeFocused();
  await page.keyboard.press("Space");
  await expect(lever(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(pickup(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("button", { name: "Close window" }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(coin(page)).toBeFocused();
});

test("default sound unlocks on use, reuses one audio context, and honors mute across reload", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const events = { contexts: 0, oscillators: 0, impacts: 0 },
      Base = window.AudioContext;
    Object.assign(window, {
      vendingAudio: events,
      AudioContext: class extends Base {
        constructor() {
          super();
          events.contexts++;
        }
        createOscillator() {
          events.oscillators++;
          return super.createOscillator();
        }
        createBufferSource() {
          events.impacts++;
          return super.createBufferSource();
        }
      },
    });
  });
  await page.reload();
  const read = () =>
    page.evaluate(
      () =>
        (
          window as unknown as {
            vendingAudio: {
              contexts: number;
              oscillators: number;
              impacts: number;
            };
          }
        ).vendingAudio,
    );
  expect(await read()).toEqual({ contexts: 0, oscillators: 0, impacts: 0 });
  const mute = page
    .locator(".else-effects-controls")
    .getByRole("button", { name: "Turn sound off", exact: true });
  await expect(mute).toHaveAttribute("aria-pressed", "true");
  await coin(page).click();
  const credit = await read();
  expect(credit.contexts).toBe(1);
  expect(credit.impacts).toBeGreaterThanOrEqual(3);
  await lever(page).click();
  await expect(pickup(page)).toBeEnabled();
  const dropped = await read();
  expect(dropped.contexts).toBe(1);
  expect(dropped.oscillators).toBeGreaterThan(credit.oscillators);
  await mute.click();
  await pickup(page).click();
  expect(await read()).toEqual(dropped);
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Turn sound on", exact: true }),
  ).toHaveAttribute("aria-pressed", "false");
  await coin(page).click();
  expect(await read()).toEqual({ contexts: 0, oscillators: 0, impacts: 0 });
});
