# Wild Frontier • The Living Wilderness

*The wilderness remembers.*

Explore an endless wilderness that remembers your actions. Track wildlife, hunt for survival, build camps and discover a world that changes with every adventure.

## Play

Use the static edition on a modern browser with WebGL2, hardware acceleration and IndexedDB. No registration or server application is needed. The separate Wild-Frontier.html edition embeds the game assets. Open that file in a compatible browser or serve it on a static host if local file access is restricted. The hosted edition is preferable for reliable saves.

**Quick Play** starts the Juniper seed in Explorer mode. New Adventure lets you set the seed, starting biome, graphics, and mode. Both use a single local save slot. Replacing an existing save requires confirmation. Progress is specific to the browser profile and origin, including the server port. Moving between file, dev and production URLs can show different saves. Clearing site storage removes progress.

1. Press Q in the opening clearing. Look north toward the antlered deer. Walk quietly with Ctrl. Right-click and hold to aim. Center the animal, hold left mouse to draw, then release. Collect the harvest with E.
2. Pick up brown log bundles and gray stones near the trail with E. Use B to select Campfire. Move the preview until green, then E to place. Step closer, press E and cook your meat. Slot 3 consumes food.
3. Visit the pond east of the trail. Fill the bottle with E and purify it at the fire. Use slot 4 to drink. Craft a rod at level 2. Use slot 5 near water and click again when the bite prompt appears.
4. Read your journal. Compare the pressure in this region with a new one. Return later to see how it recovers. The cabin is northwest of the opening clearing. Cloth from camps and hides helps you build a tent at level 3.
5. A tent sets a respawn point. E there advances eight hours. Find a cache or reach level 5 to unlock the rifle. Use a workbench to craft ammunition and to build a shelter at level 8.

| Input | Function |
| --- | --- |
| WASD, mouse | Move, look |
| Shift, Ctrl, Space | Sprint, crouch, jump |
| E, Q | Interact, toggle tracking |
| Right / left mouse | Aim / use selected item |
| 1–5 | Bow, rifle, food, water, rod |
| C, R | Switch perspective, reload or rotate preview |
| I or Tab, B | Pack, crafting |
| M, J | Map with clickable waypoint, journal |
| Escape | Cancel placement, release pointer or pause |
| Pause → Return to camp | Recover if stuck |

On touch devices use landscape orientation, the left stick, swipe to look, and the right action pad. The hand interacts. Tap the reticle to aim and hold Use to draw. Desktop has the fullest control set.

## Local development

Use Node 24 and npm. From the folder containing package.json run the following commands.

```sh
npm install
npm run dev
```

Open the URL Vite prints, normally http://localhost:5173. The engine owns its own fixed step, rendering and input loop. React draws the menu and HUD. World samples depend on the seed and start biome, while the local database stores changes and game records. The development build exposes window.g to the test driver.

## Production and deployment

```sh
npm run build
npm run preview
```

Use http://localhost:4173 for the local production check. Publish the **contents** of dist with index.html at the site root. All asset paths are relative. No rewrites, credentials, environment variables or API services are needed.

- **Netlify** — drag the extracted static build directory into manual deploy, or import the source project. netlify.toml specifies the build command and publish folder.
- **Vercel** — import the source project at its root. The included vercel.json selects Vite and dist. Use Node 24.
- **GitHub Pages** — place the contents of dist at the root of a publishing branch, add an empty .nojekyll, and select that branch and root folder in Settings → Pages. The relative base supports project subpaths.

Run npm run standalone to regenerate dist/Wild-Frontier.html after changes. Run npm run models if changing structure meshes. The offline bundle includes the third-party notices. See ATTRIBUTION.md, TESTING.md and DEVELOPMENT_STATUS.md for credits, reproduction steps and limitations.
