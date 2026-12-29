# Development status

**Playable competition build.** Includes the forest-to-camp loop, procedural exploration and persistent regional responses. It is a scoped implementation of the brief. Verification is itemized in TESTING.md. The phase names below describe the work, not a claim of 36 hours elapsed.

| Phase | Implemented |
| --- | --- |
| Foundation | TypeScript, Three.js WebGL2, 60 Hz movement simulation, gravity, slope limits, circular obstacle checks, third-person and first-person view, procedural articulated models. |
| World | Seeded elevation and moisture, three biome treatments, 128 m streamed chunks, shared edges, local render origin, seven landmark categories, automatic discoveries, cooldowns, instanced props, animated foliage and water. |
| Wildlife | Deer, rabbit, boar and wolf behavior, finite-state movement, flee and chase, tracks and feeding clues, projectile bow and rifle, region-level pressure, population drift, neighboring migration and recovery. |
| Survival | Five needs, stack inventory, crafting, placement previews, campfire and cooking, tent, shelter, box storage, workbench, fishing, partial resource loss in Survival, respawn and recovery. |
| Progress | Two modes, four weather settings, approximately 27-minute full day, manual clock and weather in Explorer, journal, XP, levels, 17 achievements, five optional sequential challenges, map, waypoint, synthesized Web Audio, touch controls, versioned IndexedDB autosaves and local preferences. |
| Final checks | Unit and integration tests, Chromium smoke runs, fog and vegetation culling, GLB packaging, production bundle, single HTML build and hosting configuration. |

## Scope and limitations

- The title screen uses an optimized original illustration with animated motes. Gameplay uses real-time 3D. No attached reference image was available. Icons include platform emoji. Journal cards use pictographs rather than bespoke illustrations.
- Terrain is unbounded by design but subject to numeric precision and storage limits. Rivers and ponds follow repeating channels with generated surrounding terrain. The common introductory clearing is intentional. Camera and movement use approximate terrain heights and circular solids. Buildings, watchtowers and caves are exterior landmarks. Navigation around dense obstacles can be imperfect.
- Local populations are approximate. An individual animal, clue or projectile is transient. Pressure and population changes persist. Food and camps influence predators through local scores. Tracks share a hoof-like glyph. The intro supplies a replacement encounter, not a scripted five-minute timer.
- Both weapons use generous arcade hit tests. There is no anatomical damage model. Draw, reload, gather and combat animations are simplified. Some equipment works passively. Items discarded from the pack cannot be picked up again. Cooking collects automatically. Survival pacing is configured and only short runs were tested.
- Regional records, explored cells, camps and discoveries grow with exploration even though loaded chunks and wildlife are capped. The implementation has a single local save slot, basic schema checks and no cloud sync. Saves are origin-specific. Distant terrain uses lower mesh detail. Software rendering forces reduced detail. There is no continuous FPS-driven quality controller.
- The audio is procedural, with stereo panning and distance cues. No music track, music mixer channel or prerecorded wildlife library. Basic touch controls omit some desktop-only actions including jump and crouch. Mobile and long-session performance are not certified.
- P2 expansions, additional biomes, vehicles, companions, photo mode, and detailed structure interiors are deferred. No public deployment was made.

## Recommended next work

Profile on representative GPUs and physical phones before judging. Optimize animation draw calls, schedule chunk generation across frames, and batch persistent exploration data for long expeditions. Then refine species-specific tracking signs and calls, improve navigation around water and cabins, and add optional save export and accessibility remapping.
