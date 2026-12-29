# Test report

Environment used Node 24.22.3, Vite, Playwright and Linux Chromium. Tests ran on the Cloud machine with software WebGL, not a consumer GPU.

## Results

- npm run build and npm run standalone passed TypeScript checking and Vite bundling. Build warnings included ignored Lucide client directives and the large JS chunk. Production JS was 993.89 kB, 270.85 kB gzipped. Title WebP was about 326 KiB. Standalone HTML was about 1.6 MiB.
- npm test passed all six tests. They check deterministic samples and sites, equal edge coordinates, recipe atomicity, stack capacity and underflow, migration and recovery calculations, valid and malformed saves, and a headless controller integration run. The latter exercises crossing midnight during rain, needs depletion, duplicate gathering, actual tent placement, overlap rejection, rest, filtered water, timing a catch and camp serialization. Browser adapters are stubbed in that integration case.
- Development browser run passed. Opened and closed New Adventure, Settings, Journal and How to Play. Launched Quick Play, used Q and mouse buttons to hit the introductory deer. Four arrows remained. To shorten the test the driver then set player coordinates at the harvest, gathering and building points and stepped the actual simulation. A second harvest attempt did not duplicate meat. Built a fire, cooked, exited, reloaded, continued and confirmed one steak, one camp, one hunt and regional pressure over 18%. Journal showed day 1, level 3. Moving the player in 128 m increments across 16 boundaries retained 25 loaded chunks. Forced death showed the Death screen and respawn returned health to 100. These are bounded checks, not a full endurance test.
- Both the production site and single HTML edition passed HTTP browser smoke tests. Opened the menu panels, started Quick Play, activated tracking, moved with W, opened inventory, paused, saved, reloaded and continued into the journal. Journal distances were 12 m and 13 m respectively. No page exceptions or console errors in these runs. Direct file navigation was blocked by managed Chromium policy, so local double-click behavior is unverified.
- Chromium touch emulation at 844 × 390 passed launch, joystick visibility, tracking via touch, inventory, pause and resume. Title layouts were also visually inspected at 1200 × 720 and 390 × 820.
- A 1000 × 640 development browser movement sample on software rendering, pixel ratio 0.67, counted 32 rendered frames over 6.3811 seconds, **5.01 FPS**. Final sampled frame had 43 draw calls and 67,908 triangles. W movement covered 17.18 m. The 30 and 60 FPS targets were not reached in this environment. The fixed-step catch-up limit slows simulation when frame time exceeds 120 ms.

## Reproduce

Use npm install, then npm test and npm run standalone. For browser tests install Chromium and set CHROME to its executable if different from /usr/bin/chromium. The driver uses an isolated browser profile.

With npm run dev running on 5173, use a second terminal.

```sh
npm run browser
node tests/measure.mjs
```

With npm run preview running on 4173, run the following in a POSIX shell.

```sh
PRODUCTION=1 npm run browser
LOCAL=1 PRODUCTION=1 npm run browser
node tests/mobile.mjs
```

## Unverified

Real GPU frame rates, physical devices, Safari and Firefox, direct file saves, all seed combinations, every menu and hotbar action, every species and achievement, precise camera clearance, extended survival balance, full rifle combat, detailed acoustic quality, multi-hour memory growth and live host deployment remain unverified. The tests do not establish competition readiness across hardware.
