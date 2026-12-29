import type { Game } from "./game";
import { distance, trail, clamp } from "./terrain";
export class Sound {
  ctx: AudioContext;
  noise: AudioBuffer;
  beds: GainNode[] = [];
  step = 0;
  call = 0;
  constructor(public g: Game) {
    document.addEventListener("pointerdown", (e) => {
      if (!window.AudioContext) return;
      if (!this.ctx) this.start();
      this.ctx.resume();
      if ((e.target as HTMLElement).closest("button"))
        this.play(450, 240, 0.09, 0.045, "ui");
    });
  }
  start() {
    const c = (this.ctx = new AudioContext());
    this.noise = c.createBuffer(1, c.sampleRate * 4, c.sampleRate);
    let data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    for (let hz of [370, 4400, 1400]) {
      let src = c.createBufferSource(),
        gain = c.createGain(),
        f = c.createBiquadFilter();
      src.buffer = this.noise;
      src.loop = true;
      f.type = "bandpass";
      f.frequency.value = hz;
      gain.gain.value = 0;
      src.connect(f).connect(gain).connect(c.destination);
      src.start(Math.random());
      this.beds.push(gain);
    }
  }
  volume(channel) {
    return this.g.pref.volume * this.g.pref[channel] * 0.0001;
  }
  play(from, to, seconds, vol, channel = "gameplay", noise = false, pan = 0) {
    let c = this.ctx;
    if (!c) return;
    let t = c.currentTime,
      gain = c.createGain(),
      sp = c.createStereoPanner();
    sp.pan.value = clamp(pan, -1, 1);
    gain.connect(sp).connect(c.destination);
    gain.gain.setValueAtTime(0.00001, t);
    gain.gain.linearRampToValueAtTime(vol * this.volume(channel), t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.00001, t + seconds);
    if (noise) {
      let n = c.createBufferSource(),
        f = c.createBiquadFilter();
      n.buffer = this.noise;
      f.frequency.setValueAtTime(from, t);
      f.frequency.exponentialRampToValueAtTime(to, t + seconds);
      n.connect(f).connect(gain);
      n.start(t, Math.random());
      n.stop(t + seconds);
    } else {
      let n = c.createOscillator();
      n.frequency.setValueAtTime(from, t);
      n.frequency.exponentialRampToValueAtTime(to, t + seconds);
      n.connect(gain);
      n.start();
      n.stop(t + seconds);
    }
  }
  quiet() {
    this.beds.forEach((b) =>
      b.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06),
    );
  }
  update() {
    if (!this.ctx) return;
    const g = this.g,
      s = g.s,
      l = g.world.land,
      night = s.hour < 6 || s.hour > 19,
      rand = Math.random(),
      v = this.volume("environment");
    let water = clamp(
      1 - Math.min(l.pond(s.x, s.z) - 10, l.river(s.x, s.z) - 4) / 12,
    );
    [
      0.09 + 0.043 * Math.sin(s.age * 0.54),
      0.16 * g.view.rain,
      0.135 * water,
    ].forEach((a, i) =>
      this.beds[i].gain.setTargetAtTime(a * v, this.ctx.currentTime, 0.26),
    );
    if (g.speed > 0.5 && g.jump < 0.04 && Math.abs(g.walk - this.step) > 3.08) {
      this.step = g.walk;
      this.play(
        trail(s.x, s.z) < 1.5 ? 560 : l.biome(s.x, s.z) === 2 ? 2400 : 1300,
        145,
        0.21,
        g.crouch ? 0.066 : 0.19,
        "gameplay",
        true,
      );
    }
    if (g.world.fires.some((f) => distance(s, f) < 6) && rand < 0.27)
      this.play(
        900 + rand * 10000,
        170,
        0.17,
        0.15,
        "environment",
        true,
        rand - 0.5,
      );
    if (s.age >= this.call) {
      this.call = s.age + 2 + rand * 5;
      let wolf = g.animals.find((a) => a.i === 2 && a.mode !== "Down");
      if (night && wolf && rand > 0.52) {
        this.play(
          315,
          530,
          2.6,
          0.083,
          "environment",
          false,
          (wolf.x - s.x) / 35,
        );
        this.play(636, 1060, 2.4, 0.024, "environment");
      } else if (night || l.biome(s.x, s.z) !== 2) {
        let f = night ? 4120 : 1610 + rand * 1240;
        for (let i = 0; i < 3; i++)
          setTimeout(() => {
            if (!g.screen)
              this.play(
                f * (1 + i * 0.08),
                f * (night ? 1.04 : 1.42),
                night ? 0.11 : 0.208,
                0.037,
                "environment",
                false,
                rand * 2 - 1,
              );
          }, i * 182);
      }
    }
    let near = g.animals.find(
      (a) => distance(a, s) < 13 && ["Flee", "Pursue"].includes(a.mode),
    );
    if (near && rand > 0.72)
      this.play(650, 120, 0.17, 0.16, "environment", true, (near.x - s.x) / 12);
  }
}
