import type { Save } from "./state";
export function milestones(s: Save) {
  let n = Object.keys(s.places).length;
  return {
    "First Steps": s.meters >= 100,
    "First Discovery": n > 0,
    "Trail Reader": s.tracks >= 5,
    "First Hunt": Object.keys(s.kills).length > 0,
    "Camp Builder": !!s.made.Campfire,
    "Home Sweet Home": !!s.made.Shelter,
    Fisherman: s.fish > 0,
    "Wilderness Chef": s.meals > 0,
    "Night Survivor": s.day >= 2,
    "Storm Walker": s.storm > 20,
    "Wildlife Observer": Object.keys(s.seen).length === 4,
    Explorer: n >= 5,
    Nomad: s.meters >= 5000,
    "Balanced Hunter": s.recovered,
    "Frontier Legend": s.day > 10,
    Settler: !!s.made.Tent,
    Cartographer: Object.keys(s.biomes).length === 3,
  };
}
export function challenge(s: Save) {
  return [
    ["Collect wood", s.wood, 5],
    ["Read tracks", s.tracks, 5],
    ["Find landmarks", Object.keys(s.places).length, 3],
    ["Catch fish", s.fish, 2],
    ["Travel on foot", Math.floor(s.meters), 2000],
  ][s.challenge];
}
export const rewards = {
  Deer: { Meat: 3, Hide: 2, Antlers: 1 },
  Rabbit: { Meat: 1, Fur: 1 },
  Wolf: { Fur: 2, Meat: 1 },
  Boar: { Meat: 3, Hide: 2 },
  Camp: { Cloth: 3, Rope: 1 },
  Cabin: { Cloth: 3, Arrow: 5 },
  Pond: { Berries: 2 },
  Tower: { Arrow: 5 },
  Cache: { Rounds: 8 },
  Cave: { Stone: 6 },
  Vista: { Feathers: 4 },
};
export const effects = {
  Steak: [45, 0, 12],
  Dinner: [42, 0, 9],
  Berries: [12, 6, 2],
  Water: [0, 52, 0],
  Bandage: [0, 0, 36],
};
