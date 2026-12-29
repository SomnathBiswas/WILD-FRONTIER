import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 844, height: 390 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://localhost:4173");
  await page.getByText("Quick Play").tap();
  await page.locator(".stick").waitFor();
  await page.locator(".pad button").nth(1).tap();
  await page.waitForFunction(() =>
    document.querySelector(".feedback")?.textContent.includes("Fresh"),
  );
  await page.getByLabel("Inventory").tap();
  await page.locator(".slots").waitFor();
  await page.getByLabel("Close").tap();
  await page.getByLabel("Pause").tap();
  await page.getByText("Resume").tap();
  await page.locator(".stick").waitFor();
  assert.deepEqual(errors, []);
  console.log("Landscape touch emulation passed");
} finally {
  await browser.close();
}
