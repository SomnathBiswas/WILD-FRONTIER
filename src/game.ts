import { Sound } from "./sound";
import { effects, milestones, rewards, challenge } from "./progress";
import { spawn, fire, projectiles, wildlife } from "./wildlife";
import * as T from "three";
import { View } from "./render";
import { World } from "./world";
import { distance, clamp, ahead, biomes } from "./terrain";
import {
  fresh,
  Save,
  region,
  weathers,
  recipes,
  transact,
  structures,
  kitchen,
  regionKey,
  database,
} from "./state";
export class Game {
  audio = new Sound(this);
  software = false;
  renderer: T.WebGLRenderer;
  view: View;
  world: World;
  s: Save = fresh();
  pref = {
    quality: innerWidth < 850 ? "Low" : "Medium",
    volume: 65,
    environment: 60,
    gameplay: 75,
    ui: 55,
    sensitivity: 1,
  };
  screen = "Home";
  message = "";
  until = 0;
  keys = new Set<string>();
  stick = [0, 0];
  aim = false;
  crouch = false;
  draw = 0;
  action = 0;
  walk = 0;
  speed = 0;
  jump = 0;
  vy = 0;
  vx = 0;
  vz = 0;
  pitch = 0.155;
  shots = [];
  tracks = [];
  tracking = false;
  plan = null;
  valid = false;
  near = null;
  animals = [];
  refresh = () => {};
  tick = 0;
  fps = 0;
  constructor() {
    try {
      Object.assign(this.pref, JSON.parse(localStorage.frontier || "{}"));
    } catch {}
    window.addEventListener("resize", () => this.size());
    document.addEventListener("pointerlockchange", () => {
      if (!document.pointerLockElement && !this.screen && this.view) {
        if (this.plan) this.plan = null;
        else this.open("Pause");
      }
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && this.view) {
        if (!this.screen) this.open("Pause");
        this.save();
      }
    });
    window.addEventListener("keydown", (e) => {
      if (e.target instanceof HTMLInputElement && e.key !== "Escape") return;
      if (["Tab", " ", "Control"].includes(e.key) && !this.screen)
        e.preventDefault();
      if (!e.repeat) this.key(e.key.toLowerCase());
    });
    window.addEventListener("keyup", (e) =>
      this.keys.delete(e.key.toLowerCase()),
    );
    window.addEventListener("mousemove", (e) => {
      if (
        !this.screen &&
        (document.pointerLockElement ||
          e.buttons ||
          e.target === this.renderer.domElement)
      )
        this.look(e.movementX, e.movementY);
    });
    let last = performance.now(),
      acc = 0,
      ui = 0,
      frames = 0,
      mark = last;
    const loop = (now) => {
      requestAnimationFrame(loop);
      let dt = Math.min(0.12, (now - last) / 1000);
      last = now;
      if (this.view && !this.screen && !document.hidden) {
        acc += dt;
        while (acc >= 1 / 60) {
          this.step(1 / 60);
          acc -= 1 / 60;
          if (this.screen) break;
        }
        this.view.draw(this, dt);
        frames++;
        if (now - mark > 1000) {
          this.fps = Math.round((frames * 1000) / (now - mark));
          frames = 0;
          mark = now;
        }
        if (now - ui > 90) {
          this.refresh();
          ui = now;
        }
      }
    };
    requestAnimationFrame(loop);
  }
  get level() {
    return 1 + Math.floor(this.s.xp / 100);
  }
  get cap() {
    return this.level >= 10 ? 40 : this.level >= 3 ? 32 : 20;
  }
  async save() {
    try {
      await database(this.s);
    } catch {
      this.say("Could not save • Check browser storage");
    }
  }
  say(t) {
    this.message = t;
    this.until = performance.now() + 4200;
    this.refresh();
  }
  start(s: Save) {
    this.s = s;
    this.renderer ??= new T.WebGLRenderer({
      antialias: false,
      powerPreference: "high-performance",
    });
    const gl = this.renderer.getContext(),
      debug = gl.getExtension("WEBGL_debug_renderer_info");
    this.software =
      !!debug &&
      /SwiftShader|llvmpipe/i.test(
        gl.getParameter(debug.UNMASKED_RENDERER_WEBGL),
      );
    const c = this.renderer.domElement;
    document.body.prepend(c);
    c.oncontextmenu = (e) => e.preventDefault();
    c.onmousedown = (e) => {
      if (e.button === 2) this.setAim();
      else if (e.button === 0) this.attack();
    };
    window.onmouseup = (e) => {
      if (e.button === 2) this.aim = false;
      if (e.button === 0) this.release();
    };
    this.view?.dispose();
    this.world = new World(s);
    this.view = new View(this.renderer, this.world);
    Object.assign(this, {
      animals: [],
      shots: [],
      tracks: [],
      tracking: false,
      plan: null,
      jump: 0,
      vy: 0,
      vx: 0,
      vz: 0,
      pitch: 0.155,
      tick: 0,
      near: null,
    });
    this.size();
    this.init();
    this.open("");
    this.save();
  }
  size() {
    if (!this.renderer || !this.view) return;
    let q = this.software ? "Low" : this.pref.quality;
    this.renderer.setPixelRatio(
      Math.min(
        this.software
          ? this.pref.quality === "High"
            ? 0.82
            : this.pref.quality === "Medium"
              ? 0.67
              : 0.5
          : devicePixelRatio,
        q === "High" ? 1.65 : q === "Medium" ? 1 : 0.75,
      ),
    );
    this.renderer.setSize(innerWidth, innerHeight);
    this.renderer.shadowMap.enabled = q !== "Low";
    this.view.cam.aspect = innerWidth / innerHeight;
    this.view.cam.updateProjectionMatrix();
  }
  open(name = "") {
    this.screen = name;
    this.keys.clear();
    this.stick = [0, 0];
    this.aim = false;
    this.draw = 0;
    if (name) {
      this.audio.quiet();
      document.exitPointerLock?.();
    } else if (matchMedia("(pointer:fine)").matches)
      this.renderer.domElement.requestPointerLock?.()?.catch(() => {});
    this.refresh();
  }
  look(x, y) {
    this.s.yaw += x * 0.003 * this.pref.sensitivity * (this.aim ? 0.5 : 1);
    this.pitch = clamp(
      this.pitch + y * 0.0026 * this.pref.sensitivity,
      -0.62,
      1.19,
    );
  }
  key(k) {
    if (this.screen) {
      if (this.busy) return;
      if (
        this.view &&
        ({ Inventory: "i", Craft: "b", Journal: "j", Map: "m" }[this.screen] ===
          k ||
          (k === "tab" && this.screen === "Inventory"))
      ) {
        this.open();
        return;
      }
      if (this.screen !== "Home" && this.screen !== "Death" && k === "escape")
        this.open(this.view ? "" : "Home");
      return;
    }
    this.keys.add(k);
    let menu = {
      i: "Inventory",
      tab: "Inventory",
      j: "Journal",
      b: "Craft",
      m: "Map",
      escape: "Pause",
    }[k];
    if (k === "escape" && this.plan) {
      this.plan = null;
      return;
    }
    if (menu) return this.open(menu);
    if (k === "q") this.tracking = !this.tracking;
    if (k === "c") this.s.first = !this.s.first;
    if (k === " " && !this.jump && this.s.stats.Stamina > 12) {
      this.vy = 6.8;
      this.s.stats.Stamina -= 12;
    }
    if (+k > 0 && +k <= 5) this.s.slot = +k - 1;
    this.extra(k);
  }
  step(dt) {
    let { s, world: w, keys: k } = this,
      l = w.land,
      st = s.stats;
    this.tick++;
    s.age += dt;
    this.action = Math.max(0, this.action - dt);
    let f = +k.has("w") - +k.has("s") + this.stick[1],
      r = +k.has("d") - +k.has("a") + this.stick[0],
      n = Math.max(1, Math.hypot(f, r));
    this.crouch = k.has("control");
    let sprint = k.has("shift") && !this.crouch && st.Stamina > 1;
    let speed =
      ((this.crouch ? 1.7 : this.aim ? 2.2 : sprint ? 8.5 : 4.5) / n) *
      (l.h(s.x, s.z) < 0 ? 0.53 : 1);
    this.vx +=
      ((Math.sin(s.yaw) * f + Math.cos(s.yaw) * r) * speed - this.vx) * 0.19;
    this.vz +=
      ((-Math.cos(s.yaw) * f + Math.sin(s.yaw) * r) * speed - this.vz) * 0.19;
    let x = s.x,
      z = s.z,
      h = l.h(x, z),
      a = x + this.vx * dt,
      b = z + this.vz * dt;
    if (!w.blocked(a, z) && l.h(a, z) - h < 0.16 + this.jump) s.x = a;
    if (!w.blocked(s.x, b) && l.h(s.x, b) - h < 0.16 + this.jump) s.z = b;
    this.speed = Math.hypot(x - s.x, z - s.z) / dt;
    s.meters += this.speed * dt;
    this.walk += dt * (this.speed > 0.1 ? this.speed * 2.13 : 1);
    st.Stamina = clamp(
      st.Stamina + dt * (sprint && this.speed > 4 ? -12 : 7),
      0,
      100,
    );
    this.vy -= 18 * dt;
    this.jump += this.vy * dt + h - l.h(s.x, s.z);
    if (this.jump <= 0) {
      if (this.vy < -13) this.damage(18, "A hard fall");
      this.jump = this.vy = 0;
    }
    w.update();
    this.sim(dt);
    if (this.tick % 2400 === 0) this.save();
  }
  reserve = [[], [], [], []];
  clue = null;
  cause = "Fall";
  bite = 0;
  casting = false;
  busy = false;
  init() {
    this.reserve = [[], [], [], []];
    this.casting = false;
    this.busy = false;
    this.badgeTime = 0;
    this.action = 0;
    this.until = 0;
    this.audio.call = 0;
    if (
      !Object.keys(this.s.kills).length &&
      Math.hypot(this.s.x, this.s.z) < 40
    )
      spawn(this, 0, { x: 0.45, z: -19 }, true);
    spawn(this, 1, { x: -4, z: -12 });
    this.tick = 0;
  }
  damage(n, cause) {
    this.cause = cause;
    this.s.stats.Health = Math.max(0, this.s.stats.Health - n);
  }
  xp(n, label) {
    let s = this.s;
    s.xp += n;
    this.say(label + "  +" + n + " XP");
    if (this.level >= 5 && !s.rifle) this.unlock();
  }
  unlock() {
    this.s.rifle = true;
    this.s.loaded = 4;
    this.say("Hunting rifle unlocked • 2 to equip");
  }
  setAim() {
    this.aim = true;
    // Preserve free aim outside the generous introductory targeting cone.
    const deer = this.animals.find((a) => a.intro && a.mode !== "Down");
    if (!deer || !this.s.tutorial) return;
    let d = distance(this.s, deer);
    const heading = Math.atan2(deer.x - this.s.x, this.s.z - deer.z);
    if (
      d < 32 &&
      Math.cos(heading - this.s.yaw) > 0.992 &&
      Math.abs(this.pitch) < 0.23 &&
      this.world.visible(this.s, deer)
    ) {
      this.pitch = Math.atan2(
        this.world.land.h(this.s.x, this.s.z) +
          0.8 -
          this.world.land.h(deer.x, deer.z),
        d + 2,
      );
    }
  }
  get water() {
    let l = this.world.land,
      s = this.s;
    return l.pond(s.x, s.z) < 12.7 || l.river(s.x, s.z) < 6.5;
  }
  attack() {
    if (this.screen || this.action > 0) return;
    if (this.plan) return this.place();
    let s = this.s;
    if (s.slot === 1) {
      if (!s.rifle) return this.say("Find a supply cache or reach level 5");
      if (!s.loaded) return this.say("R to reload");
      this.audio.play(4400, 83, 0.72, 0.82, "gameplay", true);
      s.loaded--;
      fire(this, true);
    } else if (!s.slot) {
      if (!s.bag.Arrow)
        return this.say("Craft arrows with wood and feathers • B");
      this.audio.play(140, 510, 0.62, 0.05);
      this.draw = 0.01;
    } else if (s.slot === 2)
      this.consume(s.bag.Steak ? "Steak" : s.bag.Dinner ? "Dinner" : "Berries");
    else if (s.slot === 3) this.consume("Water");
    else this.fishing();
  }
  release() {
    if (!this.draw || this.screen) return;
    if (transact(this.s.bag, { Arrow: 1 })) {
      this.audio.play(650, 82, 0.31, 0.14);
      this.audio.play(3900, 700, 0.17, 0.16, "gameplay", true);
      fire(this);
    }
    this.draw = 0;
  }
  extra(k) {
    let s = this.s;
    if (k === "r") {
      if (this.plan) this.plan.yaw += Math.PI / 4;
      else if (s.slot === 1 && s.rifle && s.loaded < 4) {
        let n = Math.min(4 - s.loaded, s.bag.Rounds || 0);
        if (n && transact(s.bag, { Rounds: n })) {
          this.audio.play(1300, 250, 0.3, 0.23, "gameplay", true);
          s.loaded += n;
          this.action = 1;
          this.say("Reloading…");
        } else this.say("No spare rounds");
      }
    }
    if (k === "e") this.interact();
  }
  sim(dt) {
    if (this.draw) this.draw = Math.min(1, this.draw + dt * 1.52);
    wildlife(this, dt);
    projectiles(this, dt);
    const { s, world: w } = this,
      st = s.stats,
      l = w.land,
      hard = s.mode === "Survival",
      rate = dt * (hard ? 1 : 0.45);
    s.hour += (dt * s.rate) / 67.5;
    if (s.hour >= 24) {
      s.hour -= 24;
      s.day++;
      this.xp(40, "A new day");
    }
    if (hard && this.tick % 9000 === 0)
      s.weather = weathers[Math.floor(Math.random() * 4)];
    let warm = s.camps.some(
      (o) =>
        distance(s, o) < 5 && ["Campfire", "Tent", "Shelter"].includes(o.type),
    );
    st.Hunger = Math.max(0, st.Hunger - rate * 0.064);
    st.Thirst = Math.max(0, st.Thirst - rate * (this.speed > 6 ? 0.1 : 0.076));
    st.Warmth = clamp(
      st.Warmth +
        rate *
          (warm
            ? 4
            : s.weather === "Rain"
              ? -0.17
              : s.hour < 6 || s.hour > 19
                ? -0.11
                : 0.25),
      0,
      100,
    );
    if (s.weather === "Rain") s.storm += this.speed * dt;
    if (!st.Thirst || !st.Hunger || !st.Warmth)
      this.damage(
        dt * 1.2,
        !st.Thirst ? "Dehydration" : !st.Hunger ? "Hunger" : "Cold",
      );
    if (st.Health <= 0) {
      this.open("Death");
      return;
    }
    if (this.casting && s.age >= this.bite && s.age - dt < this.bite)
      this.audio.play(1060, 210, 0.4, 0.15);
    if (this.casting && (!this.water || s.age > this.bite + 2)) {
      this.casting = false;
      this.say("The fish escaped");
    }
    if (this.plan) {
      let p = this.plan;
      Object.assign(p, ahead(s, p.r + 2.45));
      let h = l.h(p.x, p.z);
      this.valid =
        h > 0.45 &&
        !w.blocked(p.x, p.z, p.r) &&
        !s.camps.some((o) => distance(o, p) < p.r + o.r + 0.2) &&
        [0, 1, 2, 3, 4, 5, 6, 7].every((i) => {
          let a = ahead(p, p.r, i * 0.785);
          return Math.abs(l.h(a.x, a.z) - h) < 0.55;
        }) &&
        transact({ ...s.bag }, recipes[p.type]);
    }
    if (this.tick % 6 !== 1) return;
    this.audio.update();
    this.near =
      this.animals.find(
        (a) => a.mode === "Down" && !a.taken && distance(s, a) < 3.2,
      ) ||
      [
        ...s.camps.filter((o) => distance(s, o) < o.r + 2.15),
        ...w.goods.filter(
          (o) => !(s.used[o.id] > s.age) && distance(s, o) < 2.65,
        ),
      ].sort((a, b) => distance(s, a) - distance(s, b))[0] ||
      (this.water ? { type: "Fill bottle" } : null);
    for (let o of w.sites)
      if (!s.places[o.id] && distance(s, o) < o.r + 4) {
        s.places[o.id] = o;
        this.xp(35, "New discovery • " + o.name);
        if (o.type === "Cache") this.unlock();
        if (!transact(s.bag, {}, rewards[o.type], this.cap))
          this.say("Pack full • Supplies left behind");
        this.save();
      }
    if (this.tick % 60 === 1) {
      let key = Math.round(s.x / 32) + "," + Math.round(s.z / 32),
        bio = biomes[l.biome(s.x, s.z)];
      s.explored[key] = true;
      if (!s.biomes[bio]) {
        s.biomes[bio] = s.day;
        s.xp += 12;
      }
      const here = regionKey(s);
      if (!s.visited[here]) {
        s.xp += 10;
        s.visited[here] = true;
      }
      const r = region(s);
      if (r.pressure < 15 && r.warned) {
        r.warned = false;
        this.say("This region’s wildlife is recovering");
      }
      if (r.pressure >= 35) r.warned = true;
      if (r.predators > 0.5 && !r.warnedWolf) {
        r.warnedWolf = true;
        this.say("Predator activity is increasing nearby");
      }
      if (r.predators < 0.3) r.warnedWolf = false;
      for (let id in s.used) if (s.used[id] < s.age) delete s.used[id];
      let progress = milestones(s);
      for (let id in progress)
        if (progress[id] && !s.badges.includes(id)) {
          s.badges.push(id);
          this.audio.play(810, 1240, 0.63, 0.085, "ui");
          this.badge = id;
          this.badgeTime = s.age + 4;
          this.save();
          break;
        }
      let ch = challenge(s);
      if (ch && ch[1] >= ch[2]) {
        s.challenge++;
        this.xp(20, String(ch[0]) + " complete");
      }
    }
  }
  badge = "";
  badgeTime = 0;
  interact() {
    if (this.plan) return this.place();
    const { near: o, s } = this;
    if (!o) return;
    let bag = s.bag,
      k = o.type;
    if (o.mode === "Down") {
      if (o.taken) return;
      if (!transact(bag, {}, rewards[k], this.cap))
        return this.say("Pack full");
      o.taken = true;
      s.kills[k] = (s.kills[k] || 0) + 1;
      this.xp(45, k + " harvested • " + Object.keys(rewards[k]).join(", "));
    } else if (k === "Fill bottle") {
      if (bag.RawWater || bag.Water) return this.say("Bottle full");
      if (
        !transact(bag, {}, { [bag.Filter ? "Water" : "RawWater"]: 1 }, this.cap)
      )
        return this.say("Pack full");
      this.say(
        bag.Filter ? "Clean water collected" : "Purify water at a campfire",
      );
    } else if (k === "Campfire" || k === "Box" || k === "Bench") {
      return this.open({ Campfire: "Cook", Box: "Storage", Bench: "Craft" }[k]);
    } else if (k === "Tent" || k === "Shelter") {
      s.respawn = { x: s.x, z: s.z };
      s.hour += 8;
      if (s.hour >= 24) {
        s.day++;
        s.hour -= 24;
        this.xp(40, "Rested until morning");
      }
      s.stats.Health = 100;
      s.stats.Warmth = 100;
      this.say("Rested for 8 hours • Camp saved");
    } else {
      if (s.used[o.id] > s.age) return;
      let n =
        (k === "Wood" ? 5 : k === "Stone" ? 3 : 2) +
        (s.mode === "Explorer" ? 1 : 0) +
        (bag.Axe && k === "Wood" ? 3 : 0);
      if (!transact(bag, {}, { [k]: n }, this.cap))
        return this.say("Pack full");
      if (k === "Wood") s.wood += n;
      s.used[o.id] = s.age + 480;
      this.say("+" + n + " " + k);
    }
    this.audio.play(390, 800, 0.18, 0.11);
    this.action = 0.42;
    this.near = null;
    this.save();
  }
  can(k) {
    let cost = recipes[k] || kitchen[k];
    if (
      (k === "Rod" && this.level < 2) ||
      (k === "Tent" && this.level < 3) ||
      (k === "Shelter" && this.level < 8) ||
      (["Shelter", "Rounds"].includes(k) &&
        !this.s.camps.some(
          (o) => o.type === "Bench" && distance(o, this.s) < 5,
        ))
    )
      return false;
    return transact(
      { ...this.s.bag },
      cost,
      structures[k] ? {} : { [k]: 1 },
      this.cap,
    );
  }
  craft(k, place = false) {
    if (!this.can(k) || this.busy) return;
    if (structures[k] && !place) {
      this.plan = { type: k, yaw: 0, r: structures[k], store: {} };
      this.valid = false;
      this.open();
      return;
    }
    const { s } = this;
    const finish = () => {
      this.busy = false;
      if (
        !transact(
          s.bag,
          recipes[k] || kitchen[k],
          place ? {} : { [k]: k === "Arrow" ? 5 : k === "Rounds" ? 4 : 1 },
          this.cap,
        )
      )
        return;
      if (kitchen[k] && k !== "Water") {
        s.meals++;
        region(s).food++;
      }
      if (place) {
        s.camps.push(this.plan);
        this.plan = null;
        region(s).camps++;
        this.world.update(true);
        if (k === "Tent" || k === "Shelter") s.respawn = { x: s.x, z: s.z };
      }
      this.audio.play(220, 60, 0.21, 0.24);
      this.xp(s.made[k] ? 4 : 25, k + " ready");
      s.made[k] = (s.made[k] || 0) + 1;
      this.save();
      this.refresh();
    };
    if (kitchen[k]) {
      this.busy = true;
      this.refresh();
      setTimeout(finish, 1400);
    } else finish();
  }
  place() {
    if (this.valid && this.plan) this.craft(this.plan.type, true);
    else this.say("Choose clear, level ground");
  }
  consume(k) {
    let { stats: t, bag } = this.s,
      v = effects[k];
    if (!v || !transact(bag, { [k]: 1 })) return this.say("None in your pack");
    t.Hunger = Math.min(100, t.Hunger + v[0]);
    t.Thirst = Math.min(100, t.Thirst + v[1]);
    t.Health = Math.min(100, t.Health + v[2]);
    this.say("Used " + k);
    this.save();
  }
  fishing() {
    let s = this.s;
    if (!s.bag.Rod || !this.water)
      return this.say("Equip a crafted rod near water");
    if (!this.casting) {
      this.casting = true;
      this.bite = s.age + 2 + Math.random() * 4;
      return;
    }
    this.casting = false;
    if (
      s.age >= this.bite &&
      s.age < this.bite + 2 &&
      transact(s.bag, {}, { Fish: 1 }, this.cap)
    ) {
      s.fish++;
      this.xp(25, "Fish caught");
      this.save();
    } else this.say("Missed • Check pack space and wait for a bite");
  }
  recover(death = false) {
    let s = this.s;
    if (death) {
      if (s.mode === "Survival")
        for (let k of ["Wood", "Stone", "Berries", "Meat"])
          if (s.bag[k]) transact(s.bag, { [k]: Math.ceil(s.bag[k] / 4) });
      s.stats = fresh().stats;
    }
    Object.assign(s, s.respawn || { x: 0, z: 0 });
    this.world.update();
    for (let i = 0; i < 100 && this.world.blocked(s.x, s.z); i++) s.x += 0.5;
    this.vy = this.jump = 0;
    this.animals.forEach((a) => (a.panic = 6));
    this.open();
    this.save();
  }
}
