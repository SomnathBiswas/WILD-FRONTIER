import test from "node:test";
import assert from "node:assert/strict";
import { Land } from "../src/terrain";
import { transact, recipes, fresh, region, hunt, restore } from "../src/state";
test("terrain samples and landmarks repeat across visits and chunk edges", () => {
  let a = new Land(),
    b = new Land();
  for (let i = -12; i < 12; i++) {
    assert.deepEqual(a.sites(i, 3), b.sites(i, 3));
    for (let j = -64; j <= 64; j += 2)
      assert.equal(a.h(i * 128 + 64, j), b.h((i + 1) * 128 - 64, j));
  }
  assert.notEqual(a.h(512, 35), new Land("Other").h(512, 35));
});
test("crafting validates ingredients atomically", () => {
  let bag = { Wood: 5, Stone: 2 };
  assert.equal(transact(bag, recipes.Campfire), false);
  assert.equal(bag.Wood, 5);
  bag.Stone++;
  assert.ok(transact(bag, recipes.Campfire));
  assert.deepEqual(bag, {});
});
test("inventory capacity and underflow", () => {
  let bag = { Arrow: 1 };
  assert.ok(!transact(bag, { Arrow: 2 }));
  assert.ok(!transact(bag, {}, { Stone: 2 }, 1));
  assert.ok(transact(bag, { Arrow: 1 }, { Stone: 1 }, 1));
  assert.deepEqual(bag, { Stone: 1 });
});
test("pressure causes migration and recovers with elapsed time", () => {
  let s = fresh();
  for (let i = 0; i < 4; i++) hunt(s, s, 0);
  assert.ok(region(s).pressure > 50 && region(s, s, 1).pop[0] > 8);
  s.age += 1800;
  assert.equal(region(s).pressure, 0);
  assert.ok(s.recovered && region(s).pop[0] > 7);
});
test("world round trip and invalid data", () => {
  let s = fresh();
  s.camps.push({ type: "Box", x: 5, z: 4, store: { Stone: 2 } });
  hunt(s, s, 1);
  assert.deepEqual(restore(JSON.parse(JSON.stringify(s))), s);
  assert.throws(() => restore({}));
  assert.throws(() => restore({ ...s, bag: { Arrow: -1 } }));
});
