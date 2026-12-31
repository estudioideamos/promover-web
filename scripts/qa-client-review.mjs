import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  for (const width of [1440, 1366, 1101, 1024, 901, 768, 390, 320]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("http://127.0.0.1:4173/");
    await page.evaluate(() => document.fonts.ready);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    const brand = await page.locator(".header .brand").boundingBox();
    const logo = await page.locator(".header .original-lockup").boundingBox();
    if (width > 1100) assert.equal(Math.round(logo.width), 300);
    if (width > 900) {
      const nav = await page.locator("#navigation").boundingBox();
      assert.ok(
        brand.x + brand.width + 10 <= nav.x,
        `${width}: navigation must not overlap the enlarged logo`,
      );
    } else {
      const menu = await page.locator(".menu-toggle").boundingBox();
      assert.ok(
        brand.x + brand.width + 8 <= menu.x,
        `${width}: logo and menu must fit`,
      );
    }
    const gap = await page.evaluate(
      () =>
        document.querySelector(".hero .eyebrow").getBoundingClientRect().top -
        document.querySelector(".header .brand").getBoundingClientRect().bottom,
    );
    assert.ok(
      gap < 30,
      `${width}: logo and fabrication label must be closer (${gap})`,
    );
    assert.equal(await page.locator(".manufacture-heritage").count(), 0);
    await page.locator(".philosophy summary").click();
    assert.ok(
      !(await page.locator(".philosophy").innerText()).includes(
        "Confiabilidad estratégica",
      ),
    );
    assert.ok(
      (await page.locator(".philosophy").innerText()).includes(
        "Cumplimos lo que acordamos",
      ),
    );
    assert.equal(await page.locator("svg.brand-icon-instagram").count(), 0);
    await page.locator("#inicio").scrollIntoViewIfNeeded();
    await page.locator(".hero-product").evaluate((img) => img.decode());
    const image = await page
      .locator(".hero-product")
      .evaluate((img) => ({
        natural: img.naturalWidth,
        rendered: img.getBoundingClientRect().width,
        fit: getComputedStyle(img).objectFit,
        src: img.currentSrc,
      }));
    assert.ok(image.src.includes("hero-promover"));
    assert.ok(
      image.natural >= image.rendered - 1,
      `${width}: hero must have sufficient resolution`,
    );
    if (width <= 760) assert.equal(image.fit, "contain");
    if ([1366, 390, 320].includes(width))
      await page.screenshot({ path: `qa/client-final-${width}.png` });
    assert.deepEqual(errors, []);
    await page.close();
    console.log(
      `PASS ${width}: brand hierarchy, nearby fabrication label, navigation fit, values, Instagram and sharp full-product image`,
    );
  }
  for (const file of ["contacto.html", "gracias.html"]) {
    const page = await browser.newPage({
      viewport: { width: 1366, height: 900 },
      reducedMotion: "reduce",
    });
    await page.goto("http://127.0.0.1:4173/" + file);
    assert.equal(
      Math.round(
        (await page.locator(".header .original-lockup").boundingBox()).width,
      ),
      300,
    );
    const instagram = page.locator(".footer .brand-icon-instagram");
    assert.equal(
      await instagram.evaluate((el) => el.tagName.toLowerCase()),
      "img",
    );
    assert.ok(
      await instagram.evaluate((img) => img.complete && img.naturalWidth > 0),
    );
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.close();
    console.log(`PASS ${file}: enlarged brand and color Instagram`);
  }
} finally {
  await browser.close();
}
