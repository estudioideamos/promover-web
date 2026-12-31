import { chromium } from "@playwright/test";
import assert from "node:assert/strict";

const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  for (const width of [1366, 390, 320]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    await page.goto("http://127.0.0.1:4173/");
    const card = page.locator('[data-category="textil"]');
    await card.scrollIntoViewIfNeeded();
    await page.waitForTimeout(650);
    const icon = card.locator(".category-arrow svg");
    async function center() {
      return icon.evaluate((svg) => {
        const box = svg.getBoundingClientRect();
        const path = svg.querySelector("path");
        const ink = path.getBBox();
        const point = svg.createSVGPoint();
        point.x = ink.x + ink.width / 2;
        point.y = ink.y + ink.height / 2;
        const screen = point.matrixTransform(path.getScreenCTM());
        return {
          x: screen.x,
          y: screen.y,
          dx: screen.x - box.x - box.width / 2,
          dy: screen.y - box.y - box.height / 2,
        };
      });
    }
    const rest = await center();
    await card.hover();
    await page.waitForTimeout(300);
    const hover = await center();
    for (const state of [rest, hover]) {
      assert.ok(
        Math.abs(state.dx) < 0.5 && Math.abs(state.dy) < 0.5,
        `Chevron is off-center at ${width}: ${JSON.stringify(state)}`,
      );
    }
    assert.ok(
      Math.abs(hover.x - rest.x) < 0.5 && Math.abs(hover.y - rest.y) < 0.5,
      "Hover must preserve the chevron center",
    );
    await card.screenshot({ path: `qa/chevron-centered-${width}.png` });
    console.log(
      `PASS ${width}: chevron centered in its circle, stable on hover`,
    );
    await page.close();
  }
} finally {
  await browser.close();
}
