import { Game } from "../src/game";
import { World } from "../src/world";
import { Scene } from "three";
import { fresh, restore } from "../src/state";
import test from "node:test";
import assert from "node:assert/strict";

// Run the actual fixed-step controller headlessly with the browser adapters stubbed out.
test("storm, gathering cooldown, sleep, construction, purifying and timed fishing", () => {
  const s = fresh("Juniper", "Survival", 0, 23.999, "Rain");
  const world = new World(s);
  const g: Game = Object.assign(Object.create(Game.prototype), {
    s,
    world,
    view: { scene: new Scene() },
    audio: { play() {}, update() {} },
    keys: new Set(),
    stick: [0, 0],
    tick: 0,
    action: 0,
    jump: 0,
    vy: 0,
    vx: 0,
    vz: 0,
    walk: 0,
    animals: [],
    tracks: [],
    shots: [],
    open(k = "") {
      this.screen = k;
    },
    say() {},
    refresh() {},
    save() {},
  });
  const step = (n = 10) => {
    for (let i = 0; i < n; i++) g.step(1 / 60);
  };
  g.init();
  step();
  assert.equal(s.day, 2);
  assert.ok(
    s.stats.Warmth < 100 && s.stats.Thirst < 100 && s.stats.Hunger < 100,
  );
  Object.assign(s, { x: -2, z: -3 });
  step();
  const bundle = g.near;
  g.interact();
  g.near = bundle;
  g.interact();
  assert.equal(s.bag.Wood, 5);
  s.x = 0;
  s.z = -6;
  s.xp = 230;
  g.craft("Tent");
  step();
  assert.ok(g.valid);
  g.place();
  assert.equal(s.camps[0].type, "Tent");
  assert.ok(s.respawn);
  Object.assign(s.bag, { Wood: 12, Stone: 4 });
  g.craft("Campfire");
  step();
  assert.equal(g.valid, false);
  g.place();
  assert.equal(s.bag.Wood, 12);
  g.plan = null;
  const before = s.hour;
  g.near = s.camps[0];
  g.interact();
  assert.equal(s.hour, before + 8);
  Object.assign(s, { x: 14, z: -16 });
  Object.assign(s.bag, { Rod: 1, Filter: 1 });
  step();
  g.near = { type: "Fill bottle" };
  g.interact();
  assert.equal(s.bag.Water, 1);
  g.fishing();
  g.bite = s.age + 0.3;
  step(30);
  g.fishing();
  assert.equal(s.fish, 1);
  assert.equal(s.bag.Fish, 1);
  s.camps.push({ x: 3, z: 12, type: "Box", store: { Fish: 1 } });
  assert.deepEqual(restore(JSON.parse(JSON.stringify(s))).camps, s.camps);
  world.dispose();
});
