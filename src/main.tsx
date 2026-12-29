import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import prefab from "./structures.glb?inline";
import { registerStructure } from "./models";
import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Play,
  Compass,
  BookOpen,
  Settings,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  ChevronRight,
  Map as MapIcon,
  Trees,
  Mountain,
  Backpack,
  Heart,
  Utensils,
  Flame,
  Droplet,
  Zap,
  X,
  Pause,
  PawPrint,
  Sun,
  Footprints,
  Clock3,
  MousePointer2,
  Gamepad2,
  Tent,
  Medal,
  Cloud,
  CloudRain,
  CloudFog,
  ArrowLeft,
  Navigation,
  Crosshair,
  Hammer,
  Hand,
  Lock,
  MoveUpRight,
} from "lucide-react";
import "@fontsource/anton/latin-400.css";
import "@fontsource/oswald/latin-600.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-600.css";
import "./style.css";
import { Game } from "./game";
import {
  fresh,
  quality,
  database,
  weathers,
  region,
  species,
  recipes,
  kitchen,
  structures,
  transact,
} from "./state";
import { challenge, effects, milestones } from "./progress";
import { compass, angle } from "./wildlife";
import { distance, biomes } from "./terrain";
new GLTFLoader().load(
  prefab,
  (file) =>
    file.scene.traverse((m: any) => {
      if (m.isMesh) registerStructure(m.name, m.geometry);
    }),
  undefined,
  () => console.warn("Using procedural structures"),
);
const g = new Game();
if (import.meta.env.DEV) Object.assign(window, { g });
let saved = false,
  err = "",
  previous = "Home",
  selection = "Bow",
  config = fresh(),
  muted = 65;
const names = {
  Bench: "Workbench",
  Box: "Storage box",
  Rod: "Fishing rod",
  Steak: "Cooked meat",
  Dinner: "Cooked fish",
  Arrow: "Arrows",
  RawWater: "Untreated water",
  Pack: "Backpack",
  Filter: "Water filter",
  Shelter: "Wooden shelter",
  Water: "Drinking water",
};
const icons = {
  Bow: "🏹",
  Arrow: "➶",
  Knife: "🔪",
  Bottle: "🫙",
  Pack: "🎒",
  Compass: "🧭",
  Journal: "📖",
  Wood: "🪵",
  Stone: "🪨",
  Feathers: "🪶",
  Cloth: "🧵",
  Hide: "🟫",
  Antlers: "🦌",
  Meat: "🥩",
  Steak: "🍖",
  Water: "💧",
  RawWater: "🚰",
  Fur: "🐾",
  Berries: "🍒",
  Fish: "🐟",
  Dinner: "🍣",
  Rope: "🪢",
  Axe: "🪓",
  Bandage: "🩹",
  Filter: "⚗️",
  Rounds: "✦",
  Rod: "🎣",
  Campfire: "🔥",
  Box: "📦",
  Bench: "🛠️",
  Tent: "⛺",
  Shelter: "🛖",
  Rifle: "⌖",
};
const hints = {
  Bow: "Hold left mouse to draw. Release to fire.",
  Knife: "Used automatically when harvesting.",
  Bottle: "Fill by water with E. Purify it over a fire.",
  Pack: "Reach level 3 to unlock 32 slots.",
  Compass: "Follow the heading at the top of your screen.",
  Journal: "Press J to review discoveries.",
  RawWater: "Purify at a campfire before drinking.",
  Rod: "Use slot 5 by water. Click again at the bite.",
  Axe: "Collect three extra wood per bundle.",
  Filter: "Automatically purifies water when gathering.",
  Meat: "Cook at your campfire.",
  Fish: "Cook at your campfire.",
  Antlers: "Craft rifle rounds near a workbench.",
  Fur: "A trophy from the hunt.",
  Hide: "Craft into cloth.",
};
const label = (k) => names[k] || k;
const time = (h) =>
  [Math.floor(h), Math.floor(h * 60) % 60]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
function pref() {
  try {
    localStorage.frontier = JSON.stringify(g.pref);
  } catch {}
  g.size();
  g.refresh();
}
function visit(k) {
  previous = g.screen;
  if (k === "Journal" && g.view && g.s.meals && g.s.places["0,0:Pond"])
    g.s.tutorial = false;
  g.open(k);
}
function begin(s) {
  if (saved && !confirm("Replace the current local adventure?")) return;
  g.start(s);
  saved = true;
}
async function resume() {
  try {
    const s = await database();
    if (s) g.start(s);
    else throw Error();
  } catch {
    err = "Unable to read save. Start a new adventure.";
    saved = false;
    g.refresh();
  }
}
function Crest() {
  return (
    <svg className="crest" viewBox="0 0 218 64" fill="currentColor" aria-hidden>
      <path d="M0 55L62 51 37 59zm218 0l-62-4 25 8z" />
      {Array.from({ length: 19 }, (_, i) => (
        <path
          key={i}
          d={i % 2 ? "M109 6v8" : "M109 0v14"}
          stroke="currentColor"
          strokeWidth="1.5"
          transform={"rotate(" + (i - 9) * 9 + " 109 48)"}
        />
      ))}
      <path d="M45 57l35-30 9 6 19-20 16 18 10-5 39 31-38-22 8 11-17-10 10 16-28-29 4 14-7-3-18 19 7-15-15 9 2-12z" />
      {[53, 66, 153, 166].map((x, i) => (
        <path
          key={x}
          transform={
            "translate(" +
            x +
            " 60) scale(" +
            (i === 1 || i === 2 ? 1 : 0.73) +
            ")"
          }
          d="M0-31l-6 14h3l-6 9h4l-7 8H12L5-8h4l-6-9h3z"
        />
      ))}
    </svg>
  );
}
function Home() {
  let actions: any[] = [
    [Play, "Quick Play", () => begin(fresh())],
    [
      Compass,
      "New Adventure",
      () => {
        config = fresh("Wild-" + Math.floor(Math.random() * 99999));
        visit("New Adventure");
      },
    ],
    [BookOpen, "Wilderness Journal", () => visit("Journal")],
    [Settings, "Settings", () => visit("Settings")],
    [Gamepad2, "How to Play", () => visit("How to Play")],
  ];
  if (saved) actions.unshift([Play, "Continue Adventure", resume]);
  return (
    <main>
      <div className="dust">
        {Array.from({ length: 28 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 43) % 100) + "%",
              top: ((i * 67) % 100) + "%",
              animationDelay: -i * 0.81 + "s",
            }}
          />
        ))}
      </div>
      <div className="title">
        <Crest />
        <h1>WILD FRONTIER</h1>
        <div className="subtitle">THE LIVING WILDERNESS</div>
        <div className="tag">The wilderness remembers.</div>
        <nav>
          {actions.map(([I, k, fn]) => (
            <button key={k} onClick={fn}>
              <I fill={I === Play ? "currentColor" : "none"} />
              {k}
              <ChevronRight />
            </button>
          ))}
        </nav>
        {err && <p>{err}</p>}
      </div>
      <footer>
        <Trees /> WILD FRONTIER <em /> V1.0
      </footer>
      <aside>
        <button
          aria-label="Toggle sound"
          title="Toggle sound"
          onClick={() => {
            if (g.pref.volume) {
              muted = g.pref.volume;
              g.pref.volume = 0;
            } else g.pref.volume = muted;
            pref();
          }}
        >
          {g.pref.volume ? <Volume2 /> : <VolumeX />}
        </button>
        {document.fullscreenEnabled && (
          <button
            aria-label="Fullscreen"
            title="Fullscreen"
            onClick={() =>
              document.fullscreenElement
                ? document.exitFullscreen()
                : document.documentElement.requestFullscreen()
            }
          >
            {document.fullscreenElement ? <Minimize /> : <Maximize />}
          </button>
        )}
      </aside>
    </main>
  );
}
function select(o, k, title, opts, index = false) {
  return (
    <label>
      {title}
      <select
        value={index ? opts[o[k]] : o[k]}
        onChange={(e) => {
          o[k] = index ? opts.indexOf(e.target.value) : e.target.value;
          pref();
        }}
      >
        {opts.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
}
function range(o, k, title, max = 100, step = 1, min = 0) {
  return (
    <label>
      {title}
      <span>{k === "hour" ? time(o[k]) : o[k]}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={o[k]}
        onChange={(e) => {
          o[k] = +e.target.value;
          pref();
        }}
      />
    </label>
  );
}
function SettingsPanel({ newGame = false }) {
  let o = newGame ? config : g.s;
  return (
    <>
      {newGame && (
        <>
          <p>
            Explore an endless wilderness that remembers your actions. Track
            wildlife, hunt for survival, build camps and discover a world that
            changes with every adventure.
          </p>
          {select(o, "mode", "Game mode", ["Explorer", "Survival"])}
          <small>
            {o.mode === "Explorer"
              ? "Relaxed survival, manual time and weather, keep your pack on death."
              : "Changing weather, alert predators and partial resource loss on death."}
          </small>
          <label>
            World seed
            <input
              maxLength={45}
              value={o.seed}
              onChange={(e) => {
                o.seed = e.target.value;
                g.refresh();
              }}
            />
          </label>
          {select(o, "start", "Starting biome", biomes, true)}
        </>
      )}
      {select(g.pref, "quality", "Graphics quality", quality)}
      {(newGame || g.view) && o.mode === "Explorer" && (
        <>
          {select(o, "weather", "Weather", weathers)}
          {range(o, "intensity", "Weather intensity", 1, 0.1, 0.1)}
          {range(o, "hour", "Time of day", 23.99, 0.01)}
          {!newGame &&
            range(o, "rate", "Clock speed · 0 freezes time", 5, 0.25)}
        </>
      )}
      {newGame ? (
        <button className="primary" onClick={() => begin(o)}>
          Begin adventure <ChevronRight />
        </button>
      ) : (
        <>
          {range(g.pref, "sensitivity", "Camera sensitivity", 2, 0.1, 0.2)}
          <h3>Sound</h3>
          {["volume", "environment", "gameplay", "ui"].map((k, i) => (
            <React.Fragment key={k}>
              {range(
                g.pref,
                k,
                ["Master", "Environment", "Gameplay", "Interface"][i],
              )}
            </React.Fragment>
          ))}
          {saved && !g.view && (
            <button
              onClick={async () => {
                if (confirm("Erase this world and all progress?")) {
                  await database(null);
                  saved = false;
                  g.s = fresh();
                  g.open("Home");
                }
              }}
            >
              Reset progress
            </button>
          )}
        </>
      )}
    </>
  );
}
const controls = [
  ["WASD", "Move"],
  ["Mouse", "Look around · drag if unlocked"],
  ["Shift / Ctrl", "Sprint / crouch"],
  ["Space", "Jump"],
  ["Q", "Highlight tracks"],
  ["E", "Gather, harvest or interact"],
  ["Right mouse", "Hold to aim"],
  ["Left mouse", "Draw and release bow or use item"],
  ["1 – 5", "Bow, rifle, food, water, fishing rod"],
  ["R", "Reload rifle or rotate structure"],
  ["I / Tab", "Inventory"],
  ["B", "Craft and build"],
  ["C", "Change camera"],
  ["J / M", "Journal / map"],
  ["Esc", "Release cursor, cancel build or pause"],
];
function Journal() {
  let s = g.s,
    r = region(s);
  return (
    <>
      <div className="summary">
        Day {s.day} · Level {g.level} · {s.xp} XP · {Math.floor(s.meters)} m ·{" "}
        {s.fish} fish
      </div>
      <h3>Field notes</h3>
      <p>
        Local pressure {Math.round(r.pressure)}% ·{" "}
        {r.pressure > 35 ? "Cautious" : r.pressure > 5 ? "Alert" : "Stable"} ·
        Predator activity {Math.round(r.predators * 100)}%
      </p>
      <small>
        Repeated hunts send animals into neighboring regions. Leave these woods
        to recover and the herds will return.
      </small>
      <div className="cards">
        {species.map((k, i) => (
          <article key={k}>
            {s.seen[k] || s.kills[k] ? (
              <>
                <strong>
                  {["🦌", "🐇", "🐺", "🐗"][i]} {k}
                </strong>
                <p>
                  {
                    [
                      "Grazes in clearings. Approach quietly.",
                      "Quick to flee the meadows.",
                      "Patrols after dusk. Drawn to camps.",
                      "Territorial on the plains. Charges at close range.",
                    ][i]
                  }
                </p>
                <small>
                  Day {s.seen[k] || s.day} · {s.kills[k] || 0} hunts · ~
                  {Math.round(r.pop[i])} local
                </small>
              </>
            ) : (
              <>
                <PawPrint /> Unobserved
              </>
            )}
          </article>
        ))}
      </div>
      <h3>Places · {Object.keys(s.places).length}</h3>
      <p>
        {Object.keys(s.biomes).join(" / ") ||
          "Begin an adventure to record your discoveries."}
      </p>
      {Object.values(s.places).map((o: any) => (
        <div key={o.id}>
          {o.name} · {o.x}, {o.z}
        </div>
      ))}
      <h3>
        Achievements · {s.badges.length} / {Object.keys(milestones(s)).length}
      </h3>
      <div className="cards">
        {Object.keys(milestones(s)).map((k) => (
          <article key={k} style={{ opacity: s.badges.includes(k) ? 1 : 0.48 }}>
            {s.badges.includes(k) ? <Medal /> : <Lock />} {k}
          </article>
        ))}
      </div>
    </>
  );
}
function Inventory() {
  let s = g.s,
    b = s.bag,
    k = selection,
    box = g.screen === "Storage" ? g.near?.store : null;
  function move(from, to, k) {
    if (!from[k] || !transact(to, {}, { [k]: 1 }, to === b ? g.cap : Infinity))
      return g.say("Pack full");
    transact(from, { [k]: 1 });
    g.save();
    g.refresh();
  }
  return (
    <>
      <div className="row">
        <b>
          Pack · {Object.keys(b).length}/{g.cap}
        </b>
        <button onClick={() => g.open("Craft")}>
          <Hammer /> Craft
        </button>
      </div>
      <div className="slots">
        {Object.keys(b).map((i) => (
          <button
            className={k === i ? "chosen" : ""}
            key={i}
            onClick={() => {
              selection = i;
              g.refresh();
            }}
          >
            <strong>
              {icons[i]} ×{b[i]}
            </strong>
            {label(i)}
          </button>
        ))}
      </div>
      {b[k] && (
        <article>
          <h3>{label(k)}</h3>
          <p>
            {hints[k] ||
              (effects[k]
                ? "Restores " +
                  effects[k]
                    .map((n, i) =>
                      n ? n + " " + ["hunger", "thirst", "health"][i] : "",
                    )
                    .filter(Boolean)
                    .join(", ")
                : "Crafting material or ammunition.")}
          </p>
          <div className="row">
            {effects[k] && <button onClick={() => g.consume(k)}>Use</button>}
            {["Bow", "Rod"].includes(k) && (
              <button
                onClick={() => {
                  s.slot = k === "Bow" ? 0 : 4;
                  g.open();
                }}
              >
                Equip
              </button>
            )}
            {!["Bow", "Bottle", "Knife", "Compass", "Pack", "Journal"].includes(
              k,
            ) && (
              <>
                {box && (
                  <button onClick={() => move(b, box, k)}>Store one</button>
                )}
                <button
                  onClick={() => {
                    transact(b, { [k]: 1 });
                    if (effects[k] || k === "Meat") region(s).food++;
                    g.save();
                    g.refresh();
                  }}
                >
                  Discard one
                </button>
              </>
            )}
          </div>
        </article>
      )}
      {s.rifle && (
        <button
          onClick={() => {
            s.slot = 1;
            g.open();
          }}
        >
          Equip rifle · {s.loaded}/4
        </button>
      )}
      {box && (
        <>
          <h3>Storage · Tap to retrieve</h3>
          {Object.keys(box).map((k) => (
            <button key={k} onClick={() => move(box, b, k)}>
              {label(k)} ×{box[k]}
            </button>
          ))}
        </>
      )}
    </>
  );
}
function Craft() {
  let list = g.screen === "Cook" ? kitchen : recipes;
  return (
    <>
      {g.busy && <div className="cook">Cooking…</div>}
      <small>
        {list === recipes
          ? "Select a structure to preview it. R rotates, E places, Esc cancels."
          : "Cooked items go directly into your pack."}
      </small>
      <div className="cards">
        {Object.keys(list).map((k) => (
          <button
            key={k}
            disabled={!g.can(k) || g.busy}
            onClick={() => g.craft(k)}
          >
            <b>
              {icons[k]} {label(k)}{" "}
              {k === "Arrow" ? "×5" : k === "Rounds" ? "×4" : ""}
            </b>
            <small>
              {Object.keys(list[k]).map((i) => (
                <span
                  key={i}
                  style={{
                    color:
                      (g.s.bag[i] || 0) < list[k][i] ? "#ffa984" : "#bed89c",
                  }}
                >
                  {label(i)} {g.s.bag[i] || 0}/{list[k][i]}{" "}
                </span>
              ))}
            </small>
            <small>
              {
                {
                  Tent: "Level 3",
                  Rod: "Level 2",
                  Shelter: "Level 8 · Workbench",
                  Rounds: "Workbench",
                  Axe: "More wood",
                  Filter: "Clean water",
                  Bench: "Unlock advanced recipes",
                }[k]
              }
            </small>
          </button>
        ))}
      </div>
      {list === recipes && (
        <button onClick={() => g.open("Inventory")}>Open inventory</button>
      )}
    </>
  );
}
function Atlas() {
  let ref = useRef<HTMLCanvasElement>(null),
    s = g.s;
  useEffect(() => {
    let c = ref.current.getContext("2d"),
      l = g.world.land;
    for (let i = 0; i < 480; i += 4)
      for (let j = 0; j < 480; j += 4) {
        let x = s.x + i - 240,
          z = s.z + j - 240;
        c.fillStyle = s.explored[Math.round(x / 32) + "," + Math.round(z / 32)]
          ? l.h(x, z) < 0.1
            ? "#508b92"
            : ["#718454", "#c99c56", "#958674"][l.biome(x, z)]
          : "#263e34";
        c.fillRect(i, j, 4, 4);
      }
    c.fillStyle = "#fff5bf";
    c.font = "bold 13px sans-serif";
    for (let p of [...s.camps, ...Object.values(s.places), s.target].filter(
      Boolean,
    ))
      c.fillText(
        "◆ " + (p.name || p.type || "Waypoint"),
        p.x - s.x + 240,
        p.z - s.z + 240,
      );
    c.fillText("N ↑", 230, 21);
    c.save();
    c.translate(240, 240);
    c.rotate(s.yaw);
    c.fillStyle = "white";
    c.font = "22px sans-serif";
    c.fillText("▲", -10, 6);
    c.restore();
  });
  return (
    <>
      <canvas
        className="atlas"
        width={480}
        height={480}
        ref={ref}
        onClick={(e) => {
          let r = e.currentTarget.getBoundingClientRect();
          s.target = {
            x: s.x + ((e.clientX - r.left) * 480) / r.width - 240,
            z: s.z + ((e.clientY - r.top) * 480) / r.height - 240,
          };
          g.refresh();
        }}
      />
      <p>
        Tap to set a waypoint · {Math.round(s.x)}, {Math.round(s.z)}
      </p>
      {s.target && (
        <button
          onClick={() => {
            s.target = null;
            g.refresh();
          }}
        >
          Clear waypoint
        </button>
      )}
    </>
  );
}
function Panel() {
  let k = g.screen,
    s = g.s;
  function back() {
    if (g.busy) return;
    g.open(
      g.view
        ? k === "Pause"
          ? ""
          : previous === "Pause"
            ? "Pause"
            : ""
        : "Home",
    );
  }
  return (
    <div className="shade">
      <section key={k}>
        <div className="row heading">
          <h2>
            {{
              Journal: "Wilderness Journal",
              Pause: "Paused",
              Craft: "Craft & build",
              Death: "Lost in the wild",
              Cook: "Campfire",
            }[k] || k}
          </h2>
          {k !== "Death" && (
            <button aria-label="Close" disabled={g.busy} onClick={back}>
              <X />
            </button>
          )}
        </div>
        {k === "New Adventure" || k === "Settings" ? (
          <SettingsPanel newGame={k === "New Adventure"} />
        ) : k === "How to Play" ? (
          <>
            <p>
              Explore an endless wilderness that remembers your actions. Track
              wildlife, hunt for survival, build camps and discover a world that
              changes with every adventure.
            </p>
            {controls.map(([a, b]) => (
              <label key={a}>
                <b>{a}</b>
                {b}
              </label>
            ))}
          </>
        ) : k === "Journal" ? (
          <Journal />
        ) : k === "Pause" ? (
          <div className="stack">
            <button className="primary" onClick={() => g.open()}>
              Resume
            </button>
            {[
              "Inventory",
              "Craft",
              "Journal",
              "Map",
              "Settings",
              "How to Play",
            ].map((i) => (
              <button key={i} onClick={() => visit(i)}>
                {i === "Settings" ? "World, graphics & audio" : i}
              </button>
            ))}
            <button onClick={() => g.recover()}>Return to camp</button>
            <button
              onClick={async () => {
                await g.save();
                g.view.dispose();
                g.view = null;
                g.renderer.domElement.remove();
                g.open("Home");
              }}
            >
              Save and exit
            </button>
          </div>
        ) : k === "Death" ? (
          <>
            <p>
              {g.cause} · Day {s.day} · {Math.round(s.meters)} meters · {s.xp}{" "}
              XP
            </p>
            <button onClick={() => g.recover(true)}>Respawn</button>
          </>
        ) : k === "Map" ? (
          <Atlas />
        ) : k === "Inventory" || k === "Storage" ? (
          <Inventory />
        ) : (
          <Craft />
        )}
      </section>
    </div>
  );
}
const touch =
  matchMedia("(pointer:coarse)").matches || navigator.maxTouchPoints > 0;
function Touch() {
  let last = useRef([0, 0]);
  function stick(e) {
    let r = e.currentTarget.getBoundingClientRect();
    g.stick = [(e.clientX - r.left) / 52 - 1, 1 - (e.clientY - r.top) / 52];
  }
  return (
    <div className="touch">
      <div
        className="look"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          last.current = [e.clientX, e.clientY];
        }}
        onPointerMove={(e) => {
          if (e.buttons) {
            g.look(
              (e.clientX - last.current[0]) * 2,
              (e.clientY - last.current[1]) * 2,
            );
            last.current = [e.clientX, e.clientY];
          }
        }}
      />
      <div
        className="stick"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          stick(e);
        }}
        onPointerMove={(e) => e.buttons && stick(e)}
        onLostPointerCapture={() => (g.stick = [0, 0])}
      >
        <i
          style={{
            transform:
              "translate(" + g.stick[0] * 27 + "px," + -g.stick[1] * 27 + "px)",
          }}
        />
      </div>
      <div className="pad">
        {g.plan || g.s.slot === 1 ? (
          <button onClick={() => g.key("r")}>
            {g.plan ? "Rotate" : "Load"}
          </button>
        ) : (
          <button
            onClick={() =>
              g.keys.has("shift") ? g.keys.delete("shift") : g.key("shift")
            }
          >
            Run
          </button>
        )}
        <button onClick={() => g.key("q")}>
          <Footprints />
        </button>
        <button onClick={() => (g.aim ? (g.aim = false) : g.setAim())}>
          <Crosshair />
        </button>
        {g.plan ? (
          <button onClick={() => (g.plan = null)}>Cancel</button>
        ) : (
          <button onClick={() => g.key("b")}>
            <Hammer />
          </button>
        )}
        <button onClick={() => g.key("e")}>
          <Hand />
        </button>
        <button
          className="primary"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            g.attack();
          }}
          onLostPointerCapture={() => g.release()}
        >
          Use
        </button>
      </div>
    </div>
  );
}
function Hud() {
  const { s, near: o, clue: t } = g,
    st = s.stats,
    Weather =
      [Sun, Cloud, CloudRain, CloudFog][weathers.indexOf(s.weather)] || Sun;
  let down = g.animals.find((a) => a.mode === "Down" && !a.taken),
    ch = challenge(s);
  let task =
    !Object.keys(s.kills).length && !s.bag.Arrow
      ? "Out of arrows • Find wood and feathers • B"
      : !Object.keys(s.kills).length
        ? down
          ? "Harvest • E · " +
            compass(angle(s, down)) +
            " " +
            Math.round(distance(s, down)) +
            " m"
          : !s.tracks
            ? "Head north • Q to read tracks"
            : "Aim with right mouse • Hold left, then release"
        : !s.made.Campfire
          ? "Campfire • " +
            (s.bag.Wood || 0) +
            "/5 wood · " +
            (s.bag.Stone || 0) +
            "/3 stone • B"
          : !s.meals
            ? "E at your campfire • Cook meat"
            : !s.places["0,0:Pond"]
              ? "Explore Mirror Pond east of camp"
              : "Open your journal • J";
  if (touch)
    task = task
      .replace("Q to", "Footprints to")
      .replace(
        "Aim with right mouse • Hold left, then release",
        "Tap aim • Hold Use, then release",
      )
      .replace("E at", "Hand at");
  let track = t
    ? t.a.type +
      " " +
      (t.kind || "tracks") +
      " · " +
      (t.life > 50 ? "Fresh" : "Aging") +
      " · " +
      compass(angle(s, t.a)) +
      " · " +
      (distance(s, t.a) < 23 ? "Nearby" : "Further out")
    : "Searching for tracks…";
  let prompt = g.plan
    ? (g.valid ? "Place" : "Blocked") +
      " " +
      label(g.plan.type) +
      " • R rotate • E build"
    : g.casting
      ? s.age >= g.bite
        ? "Bite! Use now"
        : "Waiting for a bite…"
      : o
        ? (touch ? "Hand" : "E") +
          "  ·  " +
          (o.mode
            ? "Harvest "
            : o.id
              ? "Collect "
              : o.type === "Tent" || o.type === "Shelter"
                ? "Rest 8h · "
                : "") +
          label(o.type)
        : "";
  return (
    <div className="hud">
      {touch && <Touch />}
      <div className="conditions">
        <Weather />
        {time(s.hour)} · {s.weather}
        <span>Day {s.day}</span>
      </div>
      <div className="bearing">
        —　{compass(s.yaw)}　—
        <small>
          {s.target
            ? "◆ " +
              compass(angle(s, s.target)) +
              " " +
              Math.round(distance(s, s.target)) +
              " m"
            : biomes[g.world.land.biome(s.x, s.z)]}
        </small>
      </div>
      <div className="tools">
        {[
          [Backpack, "Inventory"],
          [BookOpen, "Journal"],
          [MapIcon, "Map"],
          [Pause, "Pause"],
        ].map(([I, k]: any) => (
          <button key={k} aria-label={k} onClick={() => visit(k)}>
            <I />
          </button>
        ))}
      </div>
      {s.tutorial && (
        <div className="objective">
          <button
            aria-label="Dismiss tutorial"
            onClick={() => (s.tutorial = false)}
          >
            <X />
          </button>
          <b>First light</b>
          {task}
          {s.age < 16 && (
            <p>
              You are alone in an unexplored wilderness. Find water, gather food
              and establish a camp. Beyond these trees, an endless frontier
              awaits.
            </p>
          )}
          {s.age < 24 && (
            <small>
              {touch
                ? "Left stick to move · Swipe to look"
                : "WASD move · Mouse look · Esc pause"}
            </small>
          )}
        </div>
      )}
      <div className="cross">
        {g.aim ? "⊕" : "·"}
        {g.draw > 0 && <progress value={g.draw} />}
      </div>
      <div className="feedback">
        {g.badgeTime > s.age && <p>✦ {g.badge}</p>}
        {g.tracking && <p>{track}</p>}
      </div>
      <div className="interaction">{prompt && <b>{prompt}</b>}</div>
      <div className="vitals">
        {Object.entries(st).map(([k, n], i) => {
          let I = [Heart, Utensils, Droplet, Zap, Flame][i];
          return (
            <div
              key={k}
              title={k}
              style={{
                color:
                  n < 21
                    ? "#ff6850"
                    : ["#ff8371", "#ffcd76", "#80daf5", "#bded91", "#ffac52"][
                        i
                      ],
              }}
            >
              <I />
              <meter max={100} value={n} />
              {n < 21 ? k + " low" : ""}
            </div>
          );
        })}
      </div>
      <div className="hot">
        <small>
          {
            [
              "Hunting bow · " + (s.bag.Arrow || 0) + " arrows",
              s.rifle
                ? "Rifle · " + s.loaded + "/4 · R reload"
                : "Rifle · Level 5 or cache",
              "Food",
              "Drinking water",
              "Fishing rod",
            ][s.slot]
          }
        </small>
        {["Bow", "Rifle", "Steak", "Water", "Rod"].map((k, i) => (
          <button
            key={k}
            onClick={() => g.key(String(i + 1))}
            className={s.slot === i ? "chosen" : ""}
          >
            <sup>{i + 1}</sup>
            {i === 1 && !s.rifle ? <Lock /> : icons[k]}
          </button>
        ))}
      </div>
      <div className="pressure">
        <PawPrint /> Pressure {Math.round(region(s).pressure)}% · Lv {g.level}
        {ch && (
          <button title="Skip challenge" onClick={() => s.challenge++}>
            {ch[0]} · {ch[1]}/{ch[2]} <X />
          </button>
        )}
      </div>
    </div>
  );
}
function App() {
  const [, render] = useState(0);
  g.refresh = () => render((i) => i + 1);
  useEffect(() => {
    database()
      .then((s) => {
        if (s) {
          saved = true;
          g.s = s;
        }
        g.refresh();
      })
      .catch(() => {
        err = "Could not load local data";
        g.refresh();
      });
    document.onfullscreenchange = () => g.refresh();
  }, []);
  return (
    <>
      {!g.view && <Home />}
      {g.screen && g.screen !== "Home" ? <Panel /> : !g.screen ? <Hud /> : null}
      {g.view && performance.now() < g.until && (
        <div className="toast">{g.message}</div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
