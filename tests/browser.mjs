import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1000, height: 640 },
  });
  const errors = [];
  page.on("pageerror", (e) => {
    if (!errors.length) console.error(e);
    errors.push(e);
  });
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const production = !!process.env.PRODUCTION;
  await page.goto(
    process.env.LOCAL
      ? "http://localhost:4173/Wild-Frontier.html"
      : production
        ? "http://localhost:4173"
        : "http://localhost:5173",
  );
  const click = (t) =>
    page.getByText(t, { exact: true }).first().click({ timeout: 8000 });
  for (let t of [
    "New Adventure",
    "Settings",
    "Wilderness Journal",
    "How to Play",
  ]) {
    await click(t);
    await page.getByLabel("Close").click();
  }
  await click("Quick Play");
  await page.locator(".hud").waitFor();
  await page.keyboard.press("q");
  await page.waitForTimeout(700);
  console.log("tracking", await page.locator(".feedback").innerText());
  if (!production) {
    await page.mouse.down({ button: "right" });
    await page.mouse.down();
    await page.waitForTimeout(1600);
    await page.mouse.up();
    await page.mouse.up({ button: "right" });
    await page.waitForTimeout(1400);
    console.log(
      "hunt",
      await page.evaluate(() => [
        g.s.bag.Arrow,
        g.animals[0].mode,
        g.fps,
        g.renderer.info.render,
      ]),
    );
    const result = await page.evaluate(async () => {
      let step = (n) => {
        for (let i = 0; i < n; i++) g.step(1 / 60);
      };
      const go = (x, z) => {
        Object.assign(g.s, { x, z });
        step(8);
      };
      let s = g.s,
        a = g.animals[0];
      if (a.mode !== "Down") throw Error("missed");
      go(a.x, a.z);
      g.interact();
      g.near = a;
      g.interact();
      go(-2, -3);
      g.interact();
      go(2, -5);
      g.interact();
      go(0, -8);
      g.craft("Campfire");
      step(10);
      g.place();
      step(10);
      const camp = s.camps[0];
      if (!camp) throw Error("missing camp");
      go(camp.x, camp.z);
      g.interact();
      g.craft("Steak");
      return [
        s.kills.Deer,
        s.camps.length,
        s.tracks,
        s.bag.Arrow,
        s.bag.Meat,
        g.screen,
      ];
    });
    console.log(result);
    assert.deepEqual(result, [1, 1, result[2], 4, 3, "Cook"]);
    await page.waitForTimeout(1700);
    await page.keyboard.press("Escape");
    await page.evaluate(() => {
      g.open("Pause");
    });
  } else {
    await page.keyboard.down("w");
    await page.waitForTimeout(4800);
    await page.keyboard.up("w");
    await page.keyboard.press("i");
    await page.locator("h2").waitFor();
    await page.getByLabel("Close").click();
    await page.keyboard.press("Escape");
  }
  await click("Save and exit");
  await page.reload();
  await click("Continue Adventure");
  await page.locator(".hud").waitFor();
  if (!production) {
    let result = await page.evaluate(() => [
      g.s.bag.Steak,
      g.s.camps.length,
      g.s.kills.Deer,
      g.s.regions["0,0"].pressure,
      g.s.badges,
    ]);
    console.log("restored", result);
    assert.deepEqual(result.slice(0, 3), [1, 1, 1]);
    assert.ok(result[3] > 10);
    console.log(
      "stream",
      await page.evaluate(() => {
        let w = g.world,
          counts = [];
        for (let i = 0; i <= 16; i++) {
          g.s.x = i * 128;
          w.update();
          w.detail(true);
          counts.push(w.chunks.size);
        }
        g.s.x = 0;
        w.update();
        g.damage(120, "Test");
        g.step(1 / 60);
        let screen = g.screen;
        g.recover(true);
        return [counts, screen, g.s.stats.Health, g.s.camps.length];
      }),
    );
  }
  await page.keyboard.press("j");
  await page.locator("h2").waitFor();
  console.log("journal", await page.locator(".summary").textContent());
  assert.equal(errors.length, 0, String(errors[0]));
  console.log("PASS");
} finally {
  await browser.close();
}
