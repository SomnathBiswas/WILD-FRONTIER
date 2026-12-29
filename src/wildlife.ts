import { actor } from "./models";
import { region, species, hunt } from "./state";
import { ahead, distance } from "./terrain";
import * as T from "three";
import type { Game } from "./game";
export const angle = (a, b) => Math.atan2(b.x - a.x, a.z - b.z);
export const compass = (y) =>
  ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][
    ((Math.round((y * 4) / Math.PI) % 8) + 8) % 8
  ];
export function spawn(g: Game, i, p, intro = false) {
  let { s, world: w } = g;
  if (w.blocked(p.x, p.z) || w.land.h(p.x, p.z) < 0.35) return;
  let model = g.reserve[i].pop() || actor(species[i]);
  g.view.scene.add(model.root);
  let a = {
    ...model,
    x: p.x,
    z: p.z,
    i,
    type: species[i],
    home: { x: p.x, z: p.z },
    yaw: 1.38,
    mode: "Feed",
    timer: 4,
    phase: 0,
    mark: 0,
    panic: 0,
    bite: 0,
    intro,
  };
  g.animals.push(a);
  if (intro)
    for (let z = -3; z > p.z; z -= 2.4)
      g.tracks.push({ x: (p.x * z) / p.z, z, yaw: 0, a, life: 125 });
  return a;
}
export function wildlife(g: Game, dt) {
  const { s, world: w } = g,
    l = w.land;
  let night = s.hour < 6 || s.hour > 19;
  if (g.tick % 30 === 1) {
    g.animals = g.animals.filter((a) => {
      if (!a.taken && distance(s, a) < 111) return true;
      g.view.scene.remove(a.root);
      g.reserve[a.i].push(a);
      return false;
    });
    const r = region(s);
    if (g.animals.length < 18 - r.pressure * 0.085) {
      let p = ahead(s, 29 + Math.random() * 48, Math.random() * 6.283),
        b = l.biome(p.x, p.z);
      let choice = [
          [0, 1, 1, 0, 2],
          [3, 0, 1, 3, 0],
          [0, 2, 0, 1],
        ][b],
        i = choice[Math.floor(Math.random() * choice.length)];
      if (Math.random() < r.pop[i] / [8, 12, night ? 2 : 5, 5][i])
        spawn(g, i, p);
    }
    if (
      !Object.keys(s.kills).length &&
      Math.hypot(s.x, s.z) < 31 &&
      !g.animals.some((a) => a.intro && distance(s, a) < 35)
    )
      spawn(g, 0, { x: 1, z: -21 }, true);
  }
  for (let a of g.animals) {
    let d = distance(s, a),
      speed = 0;
    if (a.mode !== "Down") {
      a.timer -= dt;
      a.panic -= dt;
      a.bite -= dt;
      if (g.tick % 12 === 1) {
        let r = region(s, a),
          sight =
            (a.intro ? 7 : 10) +
            (g.speed > 6 ? 11 : g.speed * 0.59) +
            r.pressure * 0.125;
        if (g.crouch) sight *= 0.49;
        if (s.weather === "Fog" || s.weather === "Rain") sight *= 0.78;
        let sees = d < sight && w.visible(a, s),
          wolf = a.i === 2,
          aggressive = wolf || a.i === 3;
        let enemy = g.animals.find(
          (b) => b.i === 2 && b.mode !== "Down" && distance(a, b) < 12,
        );
        let prey =
          wolf &&
          g.animals.find(
            (b) =>
              b.i < 2 &&
              b.mode !== "Down" &&
              distance(a, b) < (night ? 23 : 13) &&
              w.visible(a, b),
          );
        if (
          d < 35 &&
          Math.cos(angle(s, a) - s.yaw) > 0.85 &&
          !s.seen[a.type] &&
          w.visible(s, a)
        ) {
          s.seen[a.type] = s.day;
          g.xp(18, "Observed " + a.type);
        }
        if (
          sees &&
          aggressive &&
          a.panic <= 0 &&
          d < (s.mode === "Explorer" ? 4 : night ? 18 : 9)
        ) {
          a.yaw = angle(a, s);
          a.mode = d < 1.65 ? "Attack" : "Pursue";
          if (a.mode === "Attack" && a.bite <= 0) {
            a.bite = 2;
            g.damage(s.mode === "Explorer" ? 5 : 14, a.type);
            g.say(a.type + " attack • Sprint away!");
          }
        } else if (sees || a.panic > 0 || (!aggressive && enemy)) {
          if (a.mode !== "Alert" && a.mode !== "Flee" && a.panic <= 0) {
            a.mode = "Alert";
            a.timer = 1.25;
            a.yaw = angle(a, s);
          } else if (a.timer <= 0 || a.panic > 0 || d < 4) {
            a.mode = "Flee";
            a.yaw = angle(enemy && !aggressive ? enemy : s, a);
            a.timer = 2;
          }
        } else if (prey) {
          a.mode = "Pursue";
          a.yaw = angle(a, prey);
          if (distance(a, prey) < 1.4) {
            prey.mode = "Down";
            a.mode = "Feed";
            a.timer = 5;
          }
        } else if (
          wolf &&
          r.food + r.camps > 0 &&
          g.world.fires.some((f) => distance(f, a) < 40)
        ) {
          let fire = g.world.fires.find((f) => distance(f, a) < 40);
          a.yaw = angle(a, fire);
          a.mode = distance(a, fire) < 3 ? "Feed" : "Wander";
        } else if (a.timer <= 0 || ["Attack", "Pursue"].includes(a.mode)) {
          if (a.intro && distance(a, a.home) < 2 && a.mode !== "Flee") {
            a.mode = "Feed";
            a.timer = 3;
          } else if (distance(a, a.home) > 24) {
            a.mode = "Return";
            a.yaw = angle(a, a.home);
            a.timer = 4;
          } else {
            a.mode = ["Wander", "Idle", "Feed", night ? "Rest" : "Wander"][
              Math.floor(Math.random() * 4)
            ];
            a.timer = 2 + Math.random() * 5;
            a.yaw = Math.random() * 6.28;
          }
        }
      }
      speed = ["Wander", "Return"].includes(a.mode)
        ? 1
        : a.mode === "Flee"
          ? [6, 7, 5, 5][a.i]
          : a.mode === "Pursue"
            ? 4.7
            : 0;
      if (speed) {
        let p = ahead(a, speed * dt);
        if (!w.blocked(p.x, p.z) && l.h(p.x, p.z) > 0.18) Object.assign(a, p);
        else a.yaw += 1.12;
      }
      a.mark -= dt;
      if (a.mark < 0 && d < 47) {
        a.mark = speed ? 1.1 : 6;
        g.tracks.push({
          x: a.x,
          z: a.z,
          yaw: a.yaw,
          a,
          life: 90,
          kind: speed ? "tracks" : "feeding site",
        });
      }
    }
    a.root.position.set(a.x, l.h(a.x, a.z), a.z);
    a.root.rotation.y = -a.yaw;
    a.phase += dt * (1 + speed * 2.6);
    a.animate(a.phase, Math.min(speed * 0.52, 1), a.mode);
  }
  g.tracks = g.tracks
    .filter(
      (t) =>
        (t.life -= dt * (s.weather === "Rain" ? 3 : 1)) > 0 &&
        t.a.mode !== "Down" &&
        t.a.root.parent,
    )
    .slice(-120);
  g.clue = null;
  if (g.tracking) {
    let closest = s.weather === "Rain" ? 13 : 25;
    for (let t of g.tracks) {
      let d = distance(s, t);
      if (d < closest) {
        g.clue = t;
        closest = d;
      }
    }
    if (g.clue && !g.clue.read && closest < 8) {
      g.clue.read = true;
      s.tracks++;
      if (s.tracks === 1) g.say("Fresh animal tracks discovered");
    }
  }
}
export function fire(g: Game, gun = false) {
  const { s, world: w } = g,
    cam = g.view.cam;
  let dir = cam.getWorldDirection(new T.Vector3()),
    origin = cam.position.clone();
  let target,
    score = Infinity;
  for (let a of g.animals) {
    if (a.mode === "Down" || !w.visible(s, a)) continue;
    let v = a.root.position.clone();
    v.y += [1, 0.32, 0.75, 0.74][a.i];
    v.sub(origin);
    let d = dir.dot(v),
      miss = v.clone().addScaledVector(dir, -d).length();
    if (d > 0 && miss < 0.94 + d * (g.aim ? 0.033 : 0.021) && miss < score) {
      score = miss;
      target = v;
    }
  }
  let velocity = gun ? 95 : 32 + g.draw * 21;
  if (gun && !g.aim) {
    dir.x += (Math.random() - 0.5) * 0.02;
    dir.normalize();
  }
  if (target) {
    if (!gun) target.y += 4.9 * (target.length() / velocity) ** 2;
    dir = target.normalize();
  }
  origin.addScaledVector(dir, Math.max(0, distance(origin, s) - 0.35));
  g.shots.push({
    x: origin.x,
    z: origin.z,
    y: origin.y,
    yaw: s.yaw,
    dir: dir.multiplyScalar(velocity),
    gun,
    life: 2.6,
  });
  g.action = gun ? 0.64 : 0.34;
  g.pitch -= gun ? 0.059 : 0.009;
  for (let a of g.animals) if (distance(a, s) < (gun ? 51 : 6)) a.panic = 3;
}
export function projectiles(g: Game, dt) {
  const { s, world: w } = g;
  g.shots = g.shots.filter((p) => {
    for (let i = 0; i < 4; i++) {
      p.x += (p.dir.x * dt) / 4;
      p.z += (p.dir.z * dt) / 4;
      p.y += (p.dir.y * dt) / 4;
      if (!p.gun) p.dir.y -= (9.8 * dt) / 4;
      if (p.y < w.land.h(p.x, p.z) || w.blocked(p.x, p.z, 0.035)) return false;
      for (let a of g.animals)
        if (
          a.mode !== "Down" &&
          distance(p, a) < (a.i === 1 ? 0.61 : 1.05) &&
          Math.abs(p.y - a.root.position.y - [1, 0.32, 0.75, 0.74][a.i]) <
            (a.i === 1 ? 0.55 : 1.08)
        ) {
          a.mode = "Down";
          hunt(s, a, a.i);
          g.audio.play(260, 65, 0.21, 0.18, "gameplay", true);
          g.say("Clean hit • E to harvest • Wildlife is becoming cautious");
          return false;
        }
    }
    return (p.life -= dt) > 0;
  });
}
