import * as T from "three";
import { Land, clamp, distance, trail } from "./terrain";
import { prop, surface } from "./models";
// Border samples always stay at two meter intervals, including coarse chunks.
function coarseIndices() {
  const indices: number[] = [];
  for (let j = 0; j < 64; j += 2)
    for (let i = 0; i < 64; i += 2) {
      const a = j * 65 + i,
        ring = [a];
      if (!i) ring.push(a + 65);
      ring.push(a + 130);
      if (j === 62) ring.push(a + 131);
      ring.push(a + 132);
      if (i === 62) ring.push(a + 67);
      ring.push(a + 2);
      if (!j) ring.push(a + 1);
      if (ring.length === 4)
        indices.push(a, a + 130, a + 2, a + 130, a + 132, a + 2);
      else
        ring.forEach((v, n) =>
          indices.push(a + 66, v, ring[(n + 1) % ring.length]),
        );
    }
  return indices;
}
const coarse = new T.Uint16BufferAttribute(coarseIndices(), 1);
const ground = new T.MeshLambertMaterial({ vertexColors: true });
const water = new T.MeshPhongMaterial({
  color: 0x39a5ad,
  shininess: 55,
  flatShading: true,
});
const foliage = surface.clone(),
  breeze = { value: 0 };
foliage.onBeforeCompile = (shader) => {
  shader.uniforms.elapsed = breeze;
  shader.vertexShader =
    "uniform float elapsed;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      `
 #include <begin_vertex>
 #ifdef USE_INSTANCING
 transformed.x+=.042*min(position.y*2.,3.)*sin(elapsed*1.9+instanceMatrix[3].x*.69+instanceMatrix[3].z*.45);
 #endif
 `,
    );
};
water.onBeforeCompile = (shader) => {
  shader.uniforms.elapsed = breeze;
  shader.vertexShader =
    "varying vec3 localPoint;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nlocalPoint=position;",
    );
  shader.fragmentShader =
    "varying vec3 localPoint; uniform float elapsed;\n" +
    shader.fragmentShader.replace(
      "#include <color_fragment>",
      `
 #include <color_fragment>
 float z=localPoint.z;
 float x=localPoint.x;
 float wave=sin(10.*z+sin(x*2.+elapsed)+elapsed*1.6)+sin(z*5.+x*.48-elapsed);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.88,.78),smoothstep(1.7,2.,wave)*.63);
 `,
    );
};
export class World {
  root = new T.Group();
  chunks = new Map<string, any>();
  solids = [];
  sites = [];
  goods = [];
  center = "";
  lod = "";
  builds = new T.Group();
  fires = [];
  land: Land;
  constructor(public s) {
    this.land = new Land(s.seed, s.start);
    this.root.add(this.builds);
    this.update(true);
  }
  chunk(i, j, far) {
    let { land: l } = this,
      x = i * 128,
      z = j * 128,
      group = new T.Group(),
      solids = [],
      goods = [],
      sites = l.sites(i, j),
      sets = {};
    group.position.set(x, 0, z);
    const n = 64,
      geo = new T.PlaneGeometry(128, 128, n, n).rotateX(-Math.PI / 2),
      v = geo.attributes.position,
      colors = [];
    for (let k = 0; k < v.count; k++) {
      let a = v.getX(k) + x,
        b = v.getZ(k) + z,
        h = l.h(a, b),
        [m, r] = l.zone(a, b);
      const c = new T.Color("#dfae50")
        .lerp(new T.Color("#93ac4d"), clamp((m - 0.23) * 2.1))
        .lerp(new T.Color("#8b887e"), clamp((r - 0.55) * 4));
      if (h < 0.42 || trail(a, b) < 1.55) c.set("#cc995c");
      c.multiplyScalar(0.81 + l.hash(a, b) * 0.27);
      colors.push(c.r, c.g, c.b);
      v.setY(k, h);
    }
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    let mesh = new T.Mesh(geo, ground);
    mesh.receiveShadow = true;
    mesh.userData.full = geo.index;
    group.add(mesh);
    let pond = new T.Mesh(
      new T.PlaneGeometry(128, 128).rotateX(-Math.PI / 2),
      water,
    );
    pond.position.y = 0.04;
    group.add(pond);
    function place(type, a, b, size, yaw, h = l.h(a, b)) {
      const obj = new T.Object3D();
      obj.position.set(a - x, h, b - z);
      obj.rotation.y = yaw;
      obj.scale.setScalar(size);
      obj.updateMatrix();
      (sets[type] ??= []).push(obj.matrix);
    }
    for (let o of sites)
      if (o.r) {
        place(o.type, o.x, o.z, 1, 0);
        solids.push(o);
      }
    let rand = (k) => l.hash(i, j, k);
    for (let t = 0; t < (far ? 350 : 3600); t++) {
      let a = x + rand(t * 7) * 126 - 63,
        b = z + rand(t * 7 + 1) * 126 - 63,
        h = l.h(a, b),
        u = rand(t * 7 + 2),
        f = rand(t * 7 + 3),
        ang = f * 6.28;
      if (
        h < 0.21 ||
        trail(a, b) < (t < 428 ? 1.64 : 1.16) ||
        sites.some((o) => distance(o, { x: a, z: b }) < o.r + 1)
      )
        continue;
      if (t < 350) {
        let [m, r] = l.zone(a, b),
          rock = u < 0.12 + r * 0.2;
        if (
          (Math.abs(a) < 6 && b > -37 && b < 8) ||
          Math.hypot(a, b) < 8 ||
          (!rock && f > clamp(m * 1.35 - r * 0.46, 0.12, 1))
        )
          continue;
        let size = rock ? 0.55 + f * 1.91 : 0.55 + rand(t * 7 + 4) * 0.81;
        place(
          rock ? "Rock" : far ? "pineFar" : t % 2 ? "pine1" : "pine2",
          a,
          b,
          size,
          ang,
          h - 0.17,
        );
        solids.push({ x: a, z: b, r: size * (rock ? 0.76 : 0.21) });
      } else if (t < 428) {
        goods.push({
          x: a,
          z: b,
          type: ["Wood", "Stone", "Berries", "Feathers"][t % 4],
          id: i + "/" + j + "/" + t,
        });
      } else
        place(t % 8 ? "Grass" : "Flowers", a, b, 0.59 + u * 1.3, ang, h - 0.06);
    }
    if (!i && !j) {
      [
        [-2, -3, "Wood"],
        [2, -5, "Stone"],
        [-2, -9, "Feathers"],
        [2, -11, "Berries"],
        [3, -16, "Wood"],
        [-3, -15, "Stone"],
      ].forEach(([x, z, type], id) =>
        goods.push({ x, z, type, id: "start" + id }),
      );
    }
    for (let k in sets) {
      let m = new T.InstancedMesh(
        prop(k),
        k.startsWith("pine") || k === "Grass" || k === "Flowers"
          ? foliage
          : surface,
        sets[k].length,
      );
      m.userData = { k, list: sets[k] };
      sets[k].forEach((a, i) => m.setMatrixAt(i, a));
      m.castShadow = !far && k !== "Grass" && k !== "Flowers";
      m.receiveShadow = true;
      group.add(m);
    }
    this.root.add(group);
    return { group, solids, sites, goods, far, geo, water: pond.geometry };
  }
  free(c) {
    this.root.remove(c.group);
    c.geo.dispose();
    c.water.dispose();
    c.group.children.forEach((m) => m.isInstancedMesh && m.dispose());
  }
  update(force = false) {
    let { s } = this,
      a = Math.round(s.x / 128),
      b = Math.round(s.z / 128),
      key = a + ":" + b;
    if (this.center !== key || force) {
      this.lod = "";
      this.center = key;
      const keep = new Set<string>();
      for (let i = a - 2; i <= a + 2; i++)
        for (let j = b - 2; j <= b + 2; j++) {
          let id = i + "," + j,
            far = Math.max(Math.abs(i - a), Math.abs(j - b)) === 2;
          keep.add(id);
          let c = this.chunks.get(id);
          if (c?.far !== far) {
            if (c) this.free(c);
            this.chunks.set(id, this.chunk(i, j, far));
          }
        }
      for (let [k, c] of this.chunks)
        if (!keep.has(k)) {
          this.free(c);
          this.chunks.delete(k);
        }
      this.solids = [];
      this.sites = [];
      this.goods = [];
      this.builds.clear();
      this.fires = [];
      for (let c of this.chunks.values())
        if (!c.far) {
          this.solids.push(...c.solids);
          this.sites.push(...c.sites);
          this.goods.push(...c.goods);
        }
      for (let o of s.camps)
        if (distance(s, o) < 290) {
          let m = new T.Mesh(prop(o.type), surface);
          m.position.set(o.x, this.land.h(o.x, o.z), o.z);
          m.rotation.y = o.yaw;
          m.castShadow = true;
          this.builds.add(m);
          if (o.type !== "Campfire") this.solids.push(o);
          else this.fires.push(o);
        }
    }
  }
  detail(low: boolean) {
    breeze.value = this.s.age;
    let { s } = this,
      key = [Math.round(s.x / 10), Math.round(s.z / 10), low].join();
    if (key === this.lod) return;
    this.lod = key;
    for (let { group } of this.chunks.values()) {
      let x = group.position.x - s.x,
        z = group.position.z - s.z,
        d = Math.hypot(x, z);
      group.visible = d < (low ? 183 : 260);
      if (!group.visible) continue;
      for (let m of group.children) {
        if (m.userData.full)
          m.geometry.setIndex(d > 101 ? coarse : m.userData.full);
        if (!m.isInstancedMesh) continue;
        const { list, k } = m.userData,
          grass = k === "Grass" || k === "Flowers",
          pine = k.startsWith("pine");
        let radius = grass ? 44 : low ? 105 : 170,
          n = 0;
        if (pine) m.geometry = prop(d > 65 || low ? "pineFar" : k);
        for (let mat of list)
          if (
            (x + mat.elements[12]) ** 2 + (z + mat.elements[14]) ** 2 <
            radius ** 2
          )
            m.setMatrixAt(n++, mat);
        m.count = n;
        m.instanceMatrix.needsUpdate = true;
        m.boundingSphere = null;
        m.visible = n > 0;
      }
    }
  }
  blocked(x, z, r = 0.32) {
    return this.solids.some(
      (o) =>
        Math.abs(o.x - x) < o.r + r &&
        (o.x - x) ** 2 + (o.z - z) ** 2 < (o.r + r) ** 2,
    );
  }
  visible(a, b) {
    let n = distance(a, b);
    for (let i = 0.45; i < n - 0.38; i += 0.45)
      if (
        this.blocked(
          a.x + ((b.x - a.x) * i) / n,
          a.z + ((b.z - a.z) * i) / n,
          0.04,
        )
      )
        return false;
    return true;
  }
  dispose() {
    for (let c of this.chunks.values()) this.free(c);
  }
}
