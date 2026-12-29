export const species = ["Deer", "Rabbit", "Wolf", "Boar"];
export const weathers = ["Clear", "Overcast", "Rain", "Fog"];
export const quality = ["Low", "Medium", "High"];
export const recipes: Record<string, any> = {
  Campfire: { Wood: 5, Stone: 3 },
  Axe: { Wood: 2, Stone: 2 },
  Arrow: { Wood: 2, Feathers: 2 },
  Tent: { Wood: 4, Cloth: 3 },
  Box: { Wood: 8 },
  Rod: { Wood: 3, Rope: 1 },
  Bench: { Wood: 10, Stone: 4 },
  Shelter: { Wood: 14, Stone: 6, Rope: 2 },
  Filter: { Cloth: 1, Stone: 2 },
  Bandage: { Cloth: 1, Berries: 1 },
  Rope: { Wood: 3 },
  Cloth: { Hide: 1 },
  Rounds: { Stone: 3, Antlers: 1 },
};
export const structures = {
  Campfire: 0.8,
  Tent: 1.6,
  Box: 1,
  Bench: 1.5,
  Shelter: 3,
};
export const kitchen = {
  Steak: { Meat: 1 },
  Dinner: { Fish: 1 },
  Water: { RawWater: 1 },
};
export function fresh(
  seed = "Juniper",
  mode = "Explorer",
  start = 0,
  hour = 7,
  weather = "Clear",
) {
  return {
    version: 1,
    seed,
    mode,
    start,
    hour,
    weather,
    intensity: 1,
    rate: 1,
    x: 0,
    z: 0,
    yaw: 0,
    first: false,
    slot: 0,
    loaded: 0,
    day: 1,
    age: 0,
    xp: 0,
    bag: {
      Bow: 1,
      Arrow: 5,
      Knife: 1,
      Bottle: 1,
      Pack: 1,
      Compass: 1,
      Journal: 1,
    } as Record<string, number>,
    stats: { Health: 100, Hunger: 100, Thirst: 100, Stamina: 100, Warmth: 100 },
    camps: [],
    used: {},
    places: {},
    regions: {},
    seen: {},
    kills: {},
    biomes: {},
    badges: [],
    made: {} as Record<string, number>,
    explored: {},
    visited: {},
    meters: 0,
    fish: 0,
    meals: 0,
    tracks: 0,
    wood: 0,
    storm: 0,
    recovered: false,
    tutorial: true,
    challenge: 0,
    target: null,
    respawn: null,
    rifle: false,
  };
}
export type Save = ReturnType<typeof fresh>;
export function transact(bag, cost, reward = {}, cap = Infinity) {
  let next = { ...bag };
  for (let k in cost) {
    if (!(next[k] >= cost[k]) || cost[k] < 0) return false;
    if (!(next[k] -= cost[k])) delete next[k];
  }
  for (let k in reward) {
    if (reward[k] < 0) return false;
    next[k] = (next[k] || 0) + reward[k];
  }
  if (Object.keys(next).length > cap) return false;
  for (let k in bag) delete bag[k];
  Object.assign(bag, next);
  return true;
}
export const regionKey = (p, offset = 0) =>
  Math.round(p.x / 192) + offset + "," + Math.round(p.z / 192);
export function region(s: Save, p = s, offset = 0) {
  let id = regionKey(p, offset),
    r = (s.regions[id] ??= {
      pop: [8, 12, 3, 5],
      pressure: 0,
      last: s.age,
      recent: 0,
      predators: 0,
      camps: 0,
      food: 0,
    });
  let elapsed = Math.max(0, s.age - r.last);
  if (r.pressure >= 45) r.high = true;
  r.pressure = Math.max(0, r.pressure - elapsed * 0.055);
  if (r.high && r.pressure < 15) {
    r.high = false;
    s.recovered = true;
  }
  r.pop = r.pop.map(
    (n, i) => n + ([8, 12, 3, 5][i] - n) * (1 - Math.exp(-elapsed / 540)),
  );
  r.food = Math.max(0, r.food - elapsed / 160);
  r.predators = Math.min(
    1,
    r.food * 0.25 + r.camps * 0.09 + (s.hour < 6 || s.hour > 19 ? 0.46 : 0),
  );
  r.last = s.age;
  return r;
}
export function hunt(s, p, i) {
  let r = region(s, p);
  r.recent = s.age;
  r.pressure = Math.min(100, r.pressure + (s.mode === "Survival" ? 28 : 19));
  const migration = r.pressure > 38 ? 0.55 : 0;
  r.pop[i] = Math.max(1, r.pop[i] - 1 - migration);
  region(s, p, 1).pop[i] += migration;
}
export function restore(data): Save {
  if (
    !data ||
    !weathers.includes(data.weather) ||
    !["Explorer", "Survival"].includes(data.mode) ||
    ![
      "bag",
      "stats",
      "used",
      "places",
      "regions",
      "made",
      "kills",
      "seen",
      "biomes",
      "explored",
    ].every((k) => data[k] && typeof data[k] === "object") ||
    !Array.isArray(data.badges) ||
    !Object.keys(fresh().stats).every((k) => Number.isFinite(data.stats[k])) ||
    !Object.values(data.regions).every(
      (r: any) =>
        Array.isArray(r?.pop) &&
        r.pop.length === 4 &&
        r.pop.every(Number.isFinite),
    ) ||
    !data.camps?.every?.(
      (c) => structures[c.type] && Number.isFinite(c.x) && Number.isFinite(c.z),
    ) ||
    data.version !== 1 ||
    typeof data.seed !== "string" ||
    !Array.isArray(data.camps) ||
    !data.bag ||
    !data.stats ||
    !["x", "z", "hour", "age", "xp"].every((k) => Number.isFinite(data[k])) ||
    !Object.values(data.bag).every((n) => Number.isInteger(n) && Number(n) > 0)
  )
    throw Error("Invalid save");
  return { ...fresh(), ...data };
}
export async function database(value?: Save | null): Promise<Save | null> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    let req = indexedDB.open("Frontier", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("world");
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
  });
  return new Promise((resolve, reject) => {
    let tx = db.transaction(
        "world",
        value === undefined ? "readonly" : "readwrite",
      ),
      store = tx.objectStore("world"),
      q =
        value === undefined
          ? store.get(1)
          : value
            ? store.put(value, 1)
            : store.delete(1);
    tx.oncomplete = () => {
      db.close();
      try {
        resolve(value === undefined && q.result ? restore(q.result) : null);
      } catch (e) {
        reject(e);
      }
    };
    tx.onabort = () => reject(tx.error);
  });
}
