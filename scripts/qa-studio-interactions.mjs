import { chromium } from "@playwright/test";
import assert from "node:assert/strict";

const browser = await chromium.launch({ channel: "chrome", headless: true });
const base = "http://127.0.0.1:4173";
try {
  for (const width of [1366, 390, 320]) {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      permissions: ["clipboard-read", "clipboard-write"],
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(base);
    const heading = page.locator(".universe h2");
    await heading.scrollIntoViewIfNeeded();
    await page.waitForFunction(
      () =>
        document.querySelector(".universe h2").getAnimations({ subtree: true })
          .length > 0,
    );
    await page.waitForTimeout(850);
    assert.equal(await heading.innerText(), "Tu identidad.\nEn cada detalle.");
    await page.locator("#inicio").scrollIntoViewIfNeeded();
    await heading.scrollIntoViewIfNeeded();
    await page.waitForTimeout(650);
    assert.equal(
      await heading.evaluate(
        (el) => el.getAnimations({ subtree: true }).length,
      ),
      0,
      "Titles reveal once",
    );
    await page.locator('[data-category="textil"]').click();
    await page.waitForTimeout(450);
    for (const [selector, sign, expected] of [
      ["[data-product-next]", 1, "Marroquinería"],
      ["[data-product-previous]", -1, "Textil"],
    ]) {
      const result = await page.locator(selector).evaluate((button) => {
        button.click();
        const animation = document
          .querySelector(".dialog-copy")
          .getAnimations()[0];
        return {
          first: animation.effect.getKeyframes()[0].transform,
          title: document.querySelector("#dialog-title").textContent,
        };
      });
      assert.equal(result.title, expected);
      assert.equal(result.first, `translateX(${24 * sign}px)`);
      await page.waitForTimeout(320);
    }
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.locator("[data-product-next]").click();
    assert.equal(
      await page
        .locator("#category-dialog")
        .evaluate((el) => el.getAnimations({ subtree: true }).length),
      0,
    );
    await page.keyboard.press("Escape");
    assert.ok(
      await page
        .locator('[data-category="textil"]')
        .evaluate((el) => el === document.activeElement),
    );

    const process = page.locator(".process");
    if (width > 1100) {
      assert.ok(
        await process.evaluate((el) => el.classList.contains("has-step-story")),
      );
      for (let index = 0; index < 3; index++) {
        await page
          .locator(".process-steps article")
          .nth(index)
          .evaluate((el) =>
            el.scrollIntoView({ block: "center", behavior: "instant" }),
          );
        await page.waitForFunction(
          (i) =>
            document
              .querySelectorAll(".process-steps article")
              [i].classList.contains("is-current-step"),
          index,
        );
        await page.waitForFunction((i) => {
          const frame = document.querySelectorAll(".process-frame")[i];
          const photo = frame.querySelector("img");
          return (
            frame.classList.contains("is-active") &&
            photo.complete &&
            photo.naturalWidth > 0
          );
        }, index);
        assert.equal(
          await process.locator(".process-frame.is-active").count(),
          1,
        );
      }
      await process.screenshot({ path: `qa/studio-process-${width}.png` });
    } else {
      assert.equal(
        await process.evaluate((el) => el.classList.contains("has-step-story")),
        false,
      );
      assert.ok(
        await process
          .locator(".process-frame")
          .nth(2)
          .evaluate((el) => el.classList.contains("is-active")),
      );
    }
    await page.goto(`${base}/contacto.html`);
    const mailCopy = page.locator(".contact-channel-row .copy-contact").nth(1);
    await mailCopy.click();
    assert.equal(
      await page.evaluate(() => navigator.clipboard.readText()),
      "info@promovermarketing.com.ar",
    );
    assert.equal(await mailCopy.innerText(), "Copiado");
    assert.ok(
      await mailCopy.evaluate((el) =>
        getComputedStyle(el, "::after").content.includes("Copiado"),
      ),
      "Compiled styles must show visible copy confirmation",
    );
    const phoneCopy = page
      .locator(".contact-channel-row .copy-contact")
      .first();
    await phoneCopy.click();
    assert.equal(
      await page.evaluate(() => navigator.clipboard.readText()),
      "11 6717-2341",
    );
    assert.equal(
      await page.locator(".contact-email").getAttribute("href"),
      "mailto:info@promovermarketing.com.ar",
    );
    assert.ok(
      await phoneCopy.evaluate((el) => el.getBoundingClientRect().height >= 44),
    );
    await page
      .locator(".contact-channels")
      .screenshot({ path: `qa/studio-contact-${width}.png` });
    const mailToggle = page.locator(".footer-toggle").first();
    if (!((await mailToggle.getAttribute("open")) !== null))
      await mailToggle.locator("summary").click();
    assert.equal(
      await page.locator(".footer .copy-contact").count(),
      0,
      "Footer keeps contact links without copy controls",
    );
    assert.equal(
      await mailToggle.locator(".footer-mail").getAttribute("href"),
      "mailto:info@promovermarketing.com.ar",
    );
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page
      .locator(".footer")
      .screenshot({ path: `qa/studio-footer-${width}.png` });
    assert.deepEqual(errors, []);
    await context.close();
    console.log(
      `PASS ${width}: once-only titles, both product directions, reduced motion, process layout, clipboard and footer`,
    );
  }

  const context = await browser.newContext({
    permissions: ["clipboard-read", "clipboard-write"],
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  await page.goto(`${base}/contacto.html`);
  await page.evaluate(() => {
    navigator.clipboard.writeText = async () => {
      throw Error("API unavailable");
    };
  });
  const copy = page.locator(".contact-channel-row .copy-contact").first();
  await copy.click();
  await page.waitForFunction(() =>
    document
      .querySelector(".studio-status")
      .textContent.includes("Teléfono copiado"),
  );
  assert.equal(
    await page.evaluate(() => navigator.clipboard.readText()),
    "11 6717-2341",
  );
  assert.ok(await copy.evaluate((el) => el === document.activeElement));
  assert.equal(await page.locator(".copy-buffer").count(), 0);
  await page.evaluate(() => {
    document.execCommand = () => false;
  });
  await copy.click();
  await page.waitForFunction(() =>
    document.querySelector(".studio-status").textContent.includes("No pudimos"),
  );
  assert.equal(await copy.innerText(), "Reintentar");
  await context.close();
  const staticContext = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
  });
  const staticPage = await staticContext.newPage();
  await staticPage.goto(base);
  assert.ok(await staticPage.locator(".universe h2").isVisible());
  assert.ok(
    await staticPage.locator(".process-frame.is-active img").isVisible(),
  );
  assert.ok(
    await staticPage.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await staticContext.close();
  console.log(
    "PASS clipboard fallback, honest failure feedback, focus restoration and no-JS readable fallback",
  );
} finally {
  await browser.close();
}
