import * as T from "three";
const shapes = {
  box: new T.BoxGeometry(),
  gem: new T.DodecahedronGeometry(0.55),
  cone: new T.ConeGeometry(0.5, 1, 8),
  pole: new T.CylinderGeometry(0.43, 0.5, 1, 8),
  leaf: new T.ConeGeometry(0.5, 1, 4),
};
export const surface = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 1,
  flatShading: true,
});
const cache = new Map<string, T.BufferGeometry>();
export function form(key: string, make: (p: Painter) => void) {
  if (!cache.has(key)) {
    let p = new Painter();
    make(p);
    cache.set(key, p.finish());
  }
  return cache.get(key)!;
}
export class Painter {
  xyz = [];
  colors = [];
  part(type: string, color: string, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    let g: T.BufferGeometry = shapes[type],
      v = g.attributes.position,
      c = new T.Color(color),
      pt = new T.Vector3(),
      e = new T.Euler(rx, ry, rz);
    for (let i = 0; i < (g.index?.count ?? v.count); i++) {
      pt.fromBufferAttribute(v, g.index ? g.index.getX(i) : i);
      pt.set(pt.x * w, pt.y * h, pt.z * d).applyEuler(e);
      this.xyz.push(pt.x + x, pt.y + y, pt.z + z);
      this.colors.push(c.r, c.g, c.b);
    }
    return this;
  }
  stick(c, a, b, w) {
    const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      l = d.length(),
      e = new T.Euler().setFromQuaternion(
        new T.Quaternion().setFromUnitVectors(
          new T.Vector3(0, 1, 0),
          d.normalize(),
        ),
      );
    return this.part(
      "box",
      c,
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      w,
      l,
      w,
      e.x,
      e.y,
      e.z,
    );
  }
  finish() {
    let g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.xyz, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(this.colors, 3));
    g.computeVertexNormals();
    return g;
  }
}
const bark = "#643d29",
  oak = "#af7141",
  dark = "#34252a",
  cream = "#ffdfa3",
  red = "#ce5623",
  coal = "#26353c";
export function prop(k: string) {
  return form(k, (p) => {
    const b = p.part.bind(p);
    if (k === "Smoke") return b("gem", "#98877d", 0, 0, 0, 1, 1, 1);
    if (k === "Leaf") return b("leaf", "#f7bb39", 0, 0, 0, 1, 0.17, 0.57);
    if (k === "Flame") return b("leaf", "#ff8517", 0, 0.3, 0, 1, 1.85, 1);
    if (k.startsWith("pine")) {
      b("pole", bark, 0, 2.8, 0, 0.43, 7, 0.43);
      const tones =
        k === "pine1"
          ? ["#184441", "#206053", "#317957", "#56904e"]
          : ["#1c4039", "#305b3d", "#497341", "#799348"];
      for (let i = 0; i < 4; i++) {
        let y = 2.9 + i * 1.45,
          w = 4.6 - i * 0.76;
        b("cone", tones[i], 0, y, 0, w, 3.95, w, 0, i * 0.8);
        if (k !== "pineFar")
          for (let a = 0; a < 6; a++) {
            let t = a * 1.047 + i * 0.8;
            b(
              "leaf",
              tones[i],
              Math.sin(t) * w * 0.29,
              y - 0.91,
              Math.cos(t) * w * 0.29,
              w * 0.44,
              1.8,
              w * 0.43,
              -0.43,
              t,
              -0.1,
            );
          }
      }
    } else if (k === "Rock" || k === "Stone")
      b("gem", "#86837e", 0, 0.31, 0, 1.6, 1.23, 1.4, 0.35, 0.3, 0.18);
    else if (k === "Grass" || k === "Flowers") {
      for (let i = -2; i <= 2; i++) {
        const x = i * 0.103,
          z = (i % 2) * 0.11,
          c = new T.Color(i % 2 ? "#d7bd57" : "#a2ae48");
        for (let sign of [-1, 1]) {
          p.xyz.push(
            x - 0.074 * sign,
            -0.06,
            z,
            x + 0.074 * sign,
            -0.06,
            z,
            x + i * 0.092,
            0.39 + i * 0.057,
            z + 0.11 * i,
          );
          for (let v of [0.73, 0.73, 1.27])
            p.colors.push(c.r * v, c.g * v, c.b * v);
        }
        if (k === "Flowers" && i % 2)
          b(
            "leaf",
            i < 0 ? "#ffba20" : "#fff0bd",
            i * 0.186,
            0.39 + i * 0.052,
            i * 0.19,
            0.22,
            0.15,
            0.22,
            3.14,
          );
      }
    } else if (k === "Berries") {
      b("gem", "#678436", 0, 0.34, 0, 1.25, 1, 1.1);
      for (let a = 0; a < 10; a++)
        b(
          "gem",
          "#df2839",
          0.49 * Math.sin(a * 4),
          0.54 + (a % 3) * 0.087,
          0.45 * Math.cos(a * 4),
          0.16,
          0.17,
          0.16,
        );
    } else if (k === "Wood") {
      for (let i = 0; i < 3; i++)
        b(
          "pole",
          i === 1 ? oak : bark,
          0,
          0.14 + (i === 2 ? 0.17 : 0),
          i === 2 ? 0 : i * 0.25 - 0.12,
          0.23,
          1.25,
          0.23,
          0,
          0.13 * i,
          1.57,
        );
    } else if (k === "Feathers") {
      for (let i = -1; i <= 1; i++)
        b(
          "gem",
          "#fff5cc",
          i * 0.12,
          0.23,
          0,
          0.16,
          0.55,
          0.07,
          0,
          0,
          -i * 0.52,
        );
    } else if (k === "Campfire") {
      for (let a = 0; a < 9; a++)
        b(
          "gem",
          "#70635b",
          0.57 * Math.sin(a * 0.698),
          0.11,
          0.57 * Math.cos(a * 0.698),
          0.42,
          0.35,
          0.41,
        );
      for (let i = 0; i < 4; i++)
        b("pole", bark, 0, 0.22, 0, 0.16, 0.86, 0.16, 0, i * 0.78, 1.39);
    } else if (k === "Tent" || k === "Camp") {
      for (let s of [-1, 1])
        b(
          "box",
          k === "Camp" ? "#987346" : "#dc702a",
          s * 0.66,
          0.88,
          0,
          0.09,
          2.43,
          3,
          0,
          0,
          s * 0.63,
        );
      b("leaf", dark, 0, 0.87, -1.3, 2.7, 2, 0.2);
      b("box", bark, 0, 1.86, 0, 0.12, 0.12, 3.42);
    } else if (k === "Cabin" || k === "Shelter") {
      b("box", bark, 0, 1, 0, 5, 3.6, 4);
      for (let i = 0; i < 11; i++)
        b("box", i % 2 ? oak : "#98603b", 0, i * 0.29, 0, 5.14, 0.26, 4.14);
      for (let s of [-1, 1]) {
        b("box", coal, 0, 3.5, s * 1.27, 5.9, 0.26, 3.3, s * 0.56);
        b("box", dark, s * 1.58, 1.63, 2.09, 1.21, 1.25, 0.12);
        for (let v of [-1, 1])
          b("box", cream, s * 1.58 + v * 0.25, 1.65, 2.16, 0.43, 1, 0.05);
      }
      b("box", dark, 0, 1, 2.13, 1.17, 2.37, 0.13);
      b("box", "#736467", 1.52, 4, -0.68, 0.72, 2.4, 0.74);
    } else if (k === "Tower" || k === "Vista" || k === "Bench") {
      let h = k === "Tower" ? 6 : 1;
      for (let s of [-1, 1])
        for (let t of [-1, 1])
          b("box", bark, s, h / 2, t * 0.78, 0.24, h + 0.65, 0.24);
      b("box", oak, 0, h, 0, 2.68, 0.22, 2.1);
      if (h === 6) {
        b("cone", red, 0, 8, 0, 4, 2, 4);
        for (let i = 0; i < 12; i++)
          b("box", oak, 0, i * 0.48, 0.8, 2, 0.1, 0.15);
      }
      if (k === "Vista")
        b("pole", bark, 0, 2.5, 0, 0.15, 3, 0.15).part(
          "box",
          red,
          0.65,
          3.6,
          0,
          1.3,
          0.7,
          0.1,
        );
    } else if (k === "Cave") {
      for (let i = 0; i <= 6; i++)
        b(
          "gem",
          "#706d6b",
          2 * Math.cos(i * 0.524),
          2.8 * Math.sin(i * 0.524),
          0,
          2.5,
          2.6,
          4,
          i,
        );
      b("gem", "#211f28", 0, 0.7, -0.4, 3.7, 4, 0.9);
    } else if (k === "Track") {
      for (let s of [-1, 1])
        for (let t of [-1, 1])
          b(
            "gem",
            "#fff5ad",
            s * 0.11 + t * 0.046,
            0.05,
            s * 0.18,
            0.082,
            0.045,
            0.21,
          );
    } else {
      b("box", oak, 0, 0.46, 0, 1.56, 1, 1);
      for (let s of [-1, 1])
        b("box", coal, s * 0.45, 0.46, 0, 0.16, 1.05, 1.08);
    }
  });
}
export function actor(k: string) {
  const root = new T.Group(),
    body = new T.Group();
  root.add(body);
  function add(parent, key, fn, x = 0, y = 0, z = 0) {
    const m = new T.Mesh(form(k + key, fn), surface);
    parent.add(m);
    m.position.set(x, y, z);
    m.castShadow = true;
    return m;
  }
  let legs = [],
    arms = [],
    head,
    weapon;
  if (k === "Player") {
    add(body, "torso", (p) => {
      p.part("gem", red, 0, 1.18, 0, 0.7, 0.93, 0.52)
        .part("pole", "#eb7526", 0, 1.46, 0, 0.65, 0.23, 0.58)
        .part("box", bark, 0, 1.13, 0.29, 0.57, 0.65, 0.32)
        .part("box", oak, 0, 1.2, 0.45, 0.55, 0.31, 0.08)
        .part("pole", "#77856b", 0, 1.49, 0.35, 0.23, 0.77, 0.23, 0, 0, 1.57);
      for (let s of [-1, 1])
        p.part("box", dark, s * 0.17, 1.17, 0.504, 0.062, 0.54, 0.045).part(
          "box",
          cream,
          s * 0.17,
          1.12,
          0.535,
          0.08,
          0.07,
          0.025,
        );
      for (let i = 0; i < 4; i++)
        p.part(
          "pole",
          oak,
          0.34 + i * 0.04,
          1.48,
          0.26,
          0.024,
          0.89,
          0.024,
          0,
          0,
          -0.23,
        ).part(
          "leaf",
          cream,
          0.43 + i * 0.04,
          1.87,
          0.26,
          0.074,
          0.18,
          0.074,
          0,
          0,
          -0.23,
        );
    });
    head = add(
      body,
      "head",
      (p) =>
        p
          .part("gem", "#d6905c", 0, 0, 0, 0.45, 0.51, 0.45)
          .part("gem", dark, 0, 0.129, 0.035, 0.51, 0.44, 0.51)
          .part("gem", dark, 0, 0.25, -0.1, 0.45, 0.28, 0.43, 0.4),
      0,
      1.737,
      0,
    );
    for (let s of [-1, 1]) {
      legs.push(
        add(
          body,
          "leg",
          (p) =>
            p
              .part("pole", coal, 0, -0.34, 0, 0.25, 0.68, 0.25)
              .part("box", bark, 0, -0.72, -0.044, 0.22, 0.25, 0.34),
          s * 0.157,
          0.84,
          0,
        ),
      );
      arms.push(
        add(
          body,
          "arm",
          (p) =>
            p
              .part("pole", red, 0, -0.26, 0, 0.22, 0.54, 0.22)
              .part("gem", dark, 0, -0.6, 0, 0.18, 0.24, 0.2),
          s * 0.349,
          1.416,
          0,
        ),
      );
    }
    weapon = add(
      arms[0],
      "bow",
      (p) => {
        for (let s of [-1, 1])
          p.stick(oak, [0, 0, 0], [0, s * 0.42, 0.055], 0.048).stick(
            bark,
            [0, s * 0.42, 0.055],
            [0, s * 0.78, 0.25],
            0.038,
          );
        p.stick(cream, [0, -0.78, 0.25], [0, 0.78, 0.25], 0.009);
      },
      0,
      -0.61,
      0,
    );
  } else {
    let deer = k === "Deer",
      hare = k === "Rabbit",
      wolf = k === "Wolf",
      boar = k === "Boar";
    let c = deer ? "#b36932" : hare ? "#b4987a" : wolf ? "#656779" : "#654334",
      shade = wolf ? coal : dark;
    let h = deer ? 1 : hare ? 0.48 : 0.71;
    add(body, "body", (p) => {
      p.part("gem", c, 0, h, 0, boar ? 0.89 : 0.59, boar ? 0.99 : 0.71, 1.51)
        .part("gem", c, 0, h + 0.09, -0.43, 0.65, 0.81, 0.83)
        .part(
          "gem",
          hare || deer ? cream : shade,
          0,
          h + 0.08,
          wolf ? 1 : 0.73,
          0.24,
          wolf ? 0.94 : 0.32,
          0.26,
          wolf ? -1 : 0.38,
        );
      if (deer) p.part("pole", c, 0, h + 0.42, -0.69, 0.4, 0.97, 0.41, -0.49);
    });
    head = add(
      body,
      "head",
      (p) => {
        p.part("gem", c, 0, 0, 0, 0.5, 0.53, 0.64)
          .part(
            "gem",
            boar ? "#926551" : cream,
            0,
            -0.097,
            -0.295,
            0.33,
            0.26,
            0.43,
          )
          .part("gem", shade, 0, -0.068, -0.489, 0.2, 0.165, 0.127);
        for (let s of [-1, 1]) {
          p.part(
            "gem",
            "#18151c",
            s * 0.192,
            0.052,
            -0.198,
            0.087,
            0.09,
            0.088,
          ).part(
            "leaf",
            c,
            s * 0.168,
            hare ? 0.49 : 0.255,
            0.028,
            0.225,
            hare ? 0.95 : 0.38,
            0.19,
            0.2,
            0,
            -s * 0.44,
          );
          if (boar)
            p.part("cone", cream, s * 0.187, -0.089, -0.39, 0.105, 0.27, 0.105);
          if (deer) {
            p.stick(bark, [s * 0.1, 0.17, 0], [s * 0.38, 0.62, 0], 0.058).stick(
              bark,
              [s * 0.38, 0.62, 0],
              [s * 0.43, 0.88, -0.19],
              0.046,
            );
            for (let i = 0; i < 2; i++)
              p.stick(
                bark,
                [s * (0.23 + i * 0.1), 0.4 + i * 0.157, 0],
                [s * (0.2 + i * 0.1), 0.71 + i * 0.157, -0.15],
                0.037,
              );
          }
        }
      },
      0,
      h + (deer ? 0.81 : boar ? 0 : 0.31),
      deer ? -0.94 : -0.76,
    );
    for (let i = 0; i < 4; i++)
      legs.push(
        add(
          body,
          "leg",
          (p) =>
            p
              .part("pole", c, 0, -h * 0.35, 0, 0.206, h * 0.79, 0.23, 0.09)
              .part(
                "pole",
                shade,
                0,
                -h * 0.827,
                0,
                0.115,
                h * 0.35,
                0.135,
                -0.22,
              ),
          i % 2 ? 0.177 : -0.177,
          h,
          i < 2 ? 0.48 : -0.48,
        ),
      );
    if (hare) root.scale.setScalar(0.426);
  }
  const rifle =
    k === "Player"
      ? add(
          arms[0],
          "gun",
          (p) =>
            p
              .part("box", bark, 0, 0, 0, 0.12, 0.15, 0.82)
              .part("pole", coal, 0, 0.05, -0.54, 0.074, 0.77, 0.074, 1.57),
          0,
          -0.61,
          0,
        )
      : null;
  function animate(t, pace, mode = "", draw = 0, gun = false) {
    const step = Math.sin(t) * pace,
      dead = mode === "Down",
      duck = mode === "Rest",
      aim = mode === "Aim";
    body.rotation.z = dead ? 1.56 : 0;
    body.position.y = dead
      ? 0.24
      : duck
        ? -0.28
        : Math.abs(step) * 0.068 + 0.012 * Math.sin(t * 2);
    legs.forEach(
      (l, i) =>
        (l.rotation.x =
          (duck ? 0.86 : 0.68) * ([0, 3].includes(i) ? step : -step) +
          (duck ? 0.75 : 0)),
    );
    arms.forEach((l, i) => {
      l.rotation.x = aim
        ? 1.53 - i * draw * 0.72
        : mode === "Use"
          ? 1.2
          : i
            ? step
            : -step;
      l.rotation.z = aim && i ? -0.54 : 0;
    });
    if (weapon) {
      weapon.visible = !gun;
      rifle.visible = gun;
      rifle.rotation.x = -arms[0].rotation.x;
      weapon.rotation.x = -arms[0].rotation.x + (aim ? 0 : 0.93);
    }
    head.rotation.x =
      mode === "Feed" ? -0.89 : mode === "Alert" ? 0.23 : step * 0.11;
  }
  return { root, animate };
}
export function registerStructure(name: string, geometry: T.BufferGeometry) {
  if (!geometry.attributes.normal) geometry.computeVertexNormals();
  cache.set(name, geometry);
}
