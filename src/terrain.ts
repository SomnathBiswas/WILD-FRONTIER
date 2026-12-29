export const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const ahead = (a, d, y = a.yaw) => ({
  x: a.x + Math.sin(y) * d,
  z: a.z - Math.cos(y) * d,
});
export const biomes = ["Pine Forest", "Golden Grasslands", "Rocky Highlands"];
const smooth = (t) => t * t * (3 - 2 * t);
export const trail = (x, z) =>
  Math.abs(x - 3 * Math.sin(z * 0.09) - 6 * Math.sin(z * 0.022));
export class Land {
  seed = 0;
  constructor(
    name = "Juniper",
    public start = 0,
  ) {
    for (let c of name)
      this.seed = Math.imul(this.seed ^ c.charCodeAt(0), 16777619);
  }
  hash(x, z, k = 0) {
    let n =
      Math.imul(x, 374761393) +
      Math.imul(z, 668265263) +
      this.seed +
      Math.imul(k, 123456789);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  noise(x, z, s, k = 0) {
    x /= s;
    z /= s;
    let a = Math.floor(x),
      b = Math.floor(z),
      u = smooth(x - a),
      v = smooth(z - b);
    return (
      (this.hash(a, b, k) * (1 - u) + this.hash(a + 1, b, k) * u) * (1 - v) +
      (this.hash(a, b + 1, k) * (1 - u) + this.hash(a + 1, b + 1, k) * u) * v
    );
  }
  zone(x, z) {
    const m = smooth(clamp((Math.hypot(x, z) - 36) / 105));
    return [
      this.noise(x, z, 140, 2) * m + (1 - m) * (this.start === 1 ? 0.05 : 0.9),
      this.noise(x, z, 175, 4) * m + (1 - m) * (this.start === 2 ? 0.83 : 0.22),
    ];
  }
  biome(x, z) {
    const [w, h] = this.zone(x, z);
    return h > 0.65 ? 2 : w < 0.43 ? 1 : 0;
  }
  river(x, z) {
    return Math.abs(
      x -
        82 -
        24 * Math.sin(z * 0.023) -
        Math.round((x - 82 - 24 * Math.sin(z * 0.023)) / 384) * 384,
    );
  }
  pond(x, z) {
    return Math.hypot(
      x - 20 - 256 * Math.round((x - 20) / 256),
      z + 16 - 256 * Math.round((z + 16) / 256),
    );
  }
  h(x, z) {
    let f = smooth(clamp((Math.hypot(x, z) - 22) / 58));
    const base =
      1.65 +
      0.28 * Math.sin(z * 0.19 + x * 0.13) +
      0.18 * Math.cos(x * 0.36) +
      f *
        (10 * this.noise(x, z, 58) +
          2 * this.noise(x, z, 16) +
          Math.max(0, this.zone(x, z)[1] - 0.52) *
            (60 + 48 * this.noise(x, z, 37)));
    const d = Math.min(this.pond(x, z) - 10, this.river(x, z) - 4);
    return d < 0
      ? Math.max(-1.35, d * 0.48)
      : base * smooth(clamp(d / (5 + base * 0.9)));
  }
  sites(i, j) {
    const site = (name, type, x, z, r = 3) => ({
      name,
      type,
      x,
      z,
      r,
      id: i + "," + j + ":" + type,
    });
    let a = [];
    if (!i && !j)
      a.push(
        site("Whispering Pines Cabin", "Cabin", -12, -25),
        site("Ember Hollow", "Camp", -4, 1, 1.6),
      );
    if (i % 2 === 0 && j % 2 === 0)
      a.push(site("Mirror Pond", "Pond", i * 128 + 8, j * 128 - 16, 0));
    for (let n = 0; n < 22; n++) {
      let x = i * 128 + Math.floor(this.hash(i, j, 5 + n) * 100) - 50,
        z = j * 128 + Math.floor(this.hash(i, j, 50 + n) * 100) - 50;
      if (
        Math.hypot(x, z) < 55 ||
        this.h(x, z) < 1 ||
        this.pond(x, z) < 18 ||
        Math.max(
          ...[0, 1, 2, 3].map((k) =>
            Math.abs(
              this.h(x + 4 * Math.sin(k * 1.57), z + 4 * Math.cos(k * 1.57)) -
                this.h(x, z),
            ),
          ),
        ) > 1.2
      )
        continue;
      const k =
        this.biome(x, z) === 2 && n % 2 === 0
          ? 4
          : Math.floor(this.hash(i, j, 93) * 6);
      a.push(
        site(
          [
            "Ranger Cabin",
            "Hidden Camp",
            "Cedar Watchtower",
            "Ranger Cache",
            "Echo Cave",
            "Eagle Viewpoint",
          ][k],
          ["Cabin", "Camp", "Tower", "Cache", "Cave", "Vista"][k],
          x,
          z,
          [3, 1.6, 2, 1, 3, 1][k],
        ),
      );
      break;
    }
    return a;
  }
}
