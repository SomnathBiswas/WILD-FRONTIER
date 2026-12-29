import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1000, height: 640 },
  });
  page.on("pageerror", (e) => console.error(e.message));
  await page.goto("http://localhost:5173");
  await page.getByText("Quick Play").click();
  await page.waitForFunction(() => g.view && g.tick > 40);
  await page.keyboard.down("w");
  console.log(
    await page.evaluate(async () => {
      const start = performance.now(),
        frame = g.renderer.info.render.frame,
        meters = g.s.meters;
      await new Promise((resolve) => setTimeout(resolve, 6000));
      const dt = (performance.now() - start) / 1000;
      return {
        dt,
        fps: (g.renderer.info.render.frame - frame) / dt,
        moved: g.s.meters - meters,
        x: g.s.x,
        z: g.s.z,
        render: g.renderer.info.render,
        software: g.software,
        pixelRatio: g.renderer.getPixelRatio(),
      };
    }),
  );
  await page.keyboard.up("w");
} finally {
  await browser.close();
}
