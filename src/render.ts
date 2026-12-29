import * as T from "three";
import { World } from "./world";
import { clamp, distance, ahead } from "./terrain";
import { actor, prop, surface, Painter } from "./models";
export class View {
  scene = new T.Scene();
  cam = new T.PerspectiveCamera(62, 1, 0.055, 640);
  player = actor("Player");
  sun = new T.DirectionalLight(0xffdda4, 2);
  sky = new T.HemisphereLight(0xfff6df, 0xb7a082, 1.65);
  fog = new T.FogExp2(0xffdfa7, 0.008);
  clock = 0;
  pool = [];
  index = 0;
  weather = 0;
  rain = 0;
  light = new T.PointLight(0xff913e, 9, 8);
  rainGeo = new T.BufferGeometry();
  rainMat = new T.LineBasicMaterial({ color: "#daeafa", transparent: true });
  skybox;
  stars;
  mountains;
  disc;
  flame = new T.MeshBasicMaterial({ color: "#ffb52a" });
  smoke = new T.MeshBasicMaterial({
    color: "#ebd5b0",
    transparent: true,
    opacity: 0.21,
    depthWrite: false,
  });
  green = new T.MeshBasicMaterial({
    color: 0x79ff99,
    opacity: 0.62,
    transparent: true,
  });
  red = this.green.clone();
  constructor(
    public renderer: T.WebGLRenderer,
    public world: World,
  ) {
    this.red.color.set(0xff5533);
    this.scene.add(
      world.root,
      this.player.root,
      this.sun,
      this.sun.target,
      this.sky,
      this.light,
    );
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    Object.assign(this.sun.shadow.camera, {
      left: -32,
      right: 32,
      top: 32,
      bottom: -32,
      near: 1,
      far: 155,
    });
    this.sun.shadow.normalBias = 0.043;
    this.scene.fog = this.fog;
    this.skybox = new T.Mesh(
      new T.SphereGeometry(510, 32, 20),
      new T.ShaderMaterial({
        side: T.BackSide,
        uniforms: {
          top: { value: new T.Color() },
          low: { value: this.fog.color },
        },
        vertexShader:
          "varying float y;void main(){y=position.y/510.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `varying float y;uniform vec3 top,low;void main(){gl_FragColor=vec4(mix(low,top,smoothstep(.0,.57,y)),1.);
 #include <colorspace_fragment>
 }`,
      }),
    );
    let p = new Painter(),
      stars = [];
    for (let layer = 0; layer < 2; layer++) {
      const point = (i, j) => {
        let t = ((i % 180) * Math.PI) / 90,
          r = 110 + layer * 37 + j * 13 + 6 * Math.cos(17 * t),
          h =
            14 +
            layer * 15 +
            5 * Math.sin(9 * t) +
            4 * Math.cos(17 * t) +
            6 * Math.sin(28 * t) +
            3 * Math.sin(65 * t);
        return [
          r * Math.sin(t) + j * 2,
          j === 0 ? -6 : j === 1 ? h * 0.53 : j === 2 ? h * 0.79 : h,
          r * Math.cos(t),
        ];
      };
      for (let i = 0; i < 180; i++)
        for (let j = 0; j < 3; j++) {
          let a = point(i, j),
            b = point(i + 1, j),
            c = point(i, j + 1),
            d = point(i + 1, j + 1);
          let color = new T.Color(
            j === 2 && layer && c[1] > 32
              ? "#ffeedf"
              : layer
                ? "#788ca8"
                : "#446f74",
          );
          for (let pt of [a, c, b, b, c, d]) {
            p.xyz.push(...pt);
            p.colors.push(color.r, color.g, color.b);
          }
        }
    }
    this.mountains = new T.Mesh(p.finish(), surface);
    for (let i = 0; i < 700; i++)
      stars.push(
        Math.random() * 500 - 250,
        Math.random() * 220 + 20,
        Math.random() * 500 - 250,
      );
    this.stars = new T.Points(
      new T.BufferGeometry().setAttribute(
        "position",
        new T.Float32BufferAttribute(stars, 3),
      ),
      new T.PointsMaterial({ size: 0.85, fog: false }),
    );
    this.disc = new T.Mesh(
      new T.SphereGeometry(8),
      new T.MeshBasicMaterial({ fog: false, color: 0xfff4bd }),
    );
    this.rainGeo.setAttribute(
      "position",
      new T.Float32BufferAttribute(new Float32Array(3600), 3),
    );
    const drops = new T.LineSegments(this.rainGeo, this.rainMat);
    drops.frustumCulled = false;
    this.scene.add(this.stars, this.disc, this.skybox, this.mountains, drops);
  }
  item(type, x, y, z, size = 1, yaw = 0, mat: any = surface) {
    let m = this.pool[this.index];
    if (!m) {
      m = new T.Mesh(prop(type), mat);
      this.pool.push(m);
      this.scene.add(m);
    }
    this.index++;
    m.visible = true;
    m.geometry = prop(type);
    m.material = mat;
    m.position.set(x, y, z);
    m.rotation.set(0, yaw, 0);
    m.scale.setScalar(size);
    return m;
  }
  draw(g, dt) {
    const { s, aim, pitch } = g,
      { land: l } = this.world,
      h = l.h(s.x, s.z) + g.jump,
      t = (this.clock += dt);
    this.world.detail(g.software || g.pref.quality === "Low");
    this.index = 0;
    const a = ((s.hour - 6) * Math.PI) / 12,
      day = clamp(Math.sin(a) * 2 + 0.46),
      gold = clamp(1 - Math.abs(Math.sin(a)) * 3);
    let wet = s.weather === "Rain",
      mist = s.weather === "Fog";
    this.rain += ((wet ? s.intensity : 0) - this.rain) * dt;
    this.weather +=
      ((s.weather === "Clear" ? 0 : s.intensity) - this.weather) * dt;
    const haze = this.weather;
    this.fog.density +=
      (0.0064 +
        (mist ? 0.026 : 0.005) * haze +
        (g.pref.quality === "Low" ? 0.003 : 0) -
        this.fog.density) *
      dt;
    this.fog.color
      .set("#344964")
      .lerp(new T.Color("#ffedd2"), day)
      .lerp(new T.Color("#ffb76b"), gold * 0.69)
      .lerp(new T.Color("#acbaba"), haze * 0.74);
    this.skybox.material.uniforms.top.value
      .set("#071832")
      .lerp(new T.Color("#55b9e2"), day)
      .lerp(new T.Color("#8d9da8"), haze * 0.93);
    this.sky.intensity = 0.56 + day * 1.26;
    this.sky.color.set("#7395e1").lerp(new T.Color("#fff4e8"), day);
    this.sun.intensity = (0.56 + day * 1.88) * (1 - haze * 0.8);
    this.sun.color
      .set("#aecfff")
      .lerp(new T.Color("#fff4d4"), day)
      .lerp(new T.Color("#ffb768"), gold);
    this.sun.target.position.set(s.x, h, s.z);
    this.sun.position
      .set(Math.cos(a) * 49, 14 + Math.abs(Math.sin(a)) * 54, -34)
      .add(this.sun.target.position);
    this.disc.position
      .copy(this.sun.position)
      .sub(this.sun.target.position)
      .multiplyScalar(3)
      .add(this.sun.target.position);
    this.disc.visible = haze < 0.58;
    this.skybox.position.set(s.x, h, s.z);
    this.stars.position.copy(this.skybox.position);
    this.stars.visible = day < 0.26 && haze < 0.5;
    this.mountains.position.set(s.x, 0, s.z);
    let drops = this.rainGeo.attributes.position;
    this.rainMat.opacity = this.rain * 0.57;
    this.rainGeo.setDrawRange(0, this.rain > 0.01 ? 1200 : 0);
    if (this.rain > 0.01)
      for (let i = 0; i < 1200; i += 2) {
        let x = s.x + 12 * Math.sin(i * 32),
          z = s.z + 12 * Math.cos(i * 51),
          y = h + 10 - ((i * 0.859 + t * 17) % 12);
        drops.setXYZ(i, x, y, z);
        drops.setXYZ(i + 1, x + 0.07, y - 0.49, z);
      }
    drops.needsUpdate = true;
    const hero = this.player;
    hero.root.position.set(s.x, h, s.z);
    hero.root.rotation.y = -s.yaw;
    hero.root.visible = !s.first;
    hero.animate(
      g.walk,
      g.speed / 5,
      g.action > 0 ? "Use" : aim || g.draw ? "Aim" : g.crouch ? "Rest" : "",
      g.draw,
      s.slot === 1,
    );
    const eye = h + (g.crouch ? 1.24 : 1.67),
      back = s.first ? 0 : aim ? 2.55 : 5.35;
    let at = ahead(s, s.first ? 0 : aim ? 0.75 : 0.48, s.yaw + Math.PI / 2);
    if (this.world.blocked(at.x, at.z, 0.15)) {
      at.x = s.x;
      at.z = s.z;
    }
    this.cam.position.set(at.x, eye, at.z);
    for (let i = 0.17; i <= back; i += 0.17) {
      let b = ahead(at, -i * Math.cos(pitch), s.yaw),
        y = eye + i * Math.sin(pitch) + i * (aim ? 0.06 : 0.14);
      if (y < l.h(b.x, b.z) + 0.25 || this.world.blocked(b.x, b.z, 0.16)) break;
      this.cam.position.set(b.x, y, b.z);
    }
    if (back && distance(this.cam.position, s) < 1.25)
      hero.root.visible = false;
    this.cam.rotation.set(-pitch, -s.yaw, 0, "YXZ");
    this.cam.fov += ((aim ? 39 : 62) - this.cam.fov) * clamp(dt * 14);
    this.cam.updateProjectionMatrix();
    this.cam.updateMatrixWorld();
    for (let o of this.world.goods)
      if (distance(s, o) < 43 && !(s.used[o.id] > s.age))
        this.item(
          o.type,
          o.x,
          l.h(o.x, o.z),
          o.z,
          o.type === "Stone" ? 0.54 : 1,
          0,
          g.near === o ? this.green : surface,
        );
    for (let o of g.tracks)
      if (distance(s, o) < (g.tracking ? 39 : 8))
        this.item(
          "Track",
          o.x,
          l.h(o.x, o.z) + 0.12,
          o.z,
          g.tracking ? 1.65 : 0.92,
          -o.yaw,
          g.tracking ? this.green : surface,
        );
    if (g.plan) {
      let o = g.plan;
      this.item(
        o.type,
        o.x,
        l.h(o.x, o.z),
        o.z,
        1,
        o.yaw,
        g.valid ? this.green : this.red,
      );
    }
    for (let o of g.shots)
      this.item("Wood", o.x, o.y, o.z, 0.18, -o.yaw).scale.set(
        0.06,
        0.09,
        0.59,
      );
    this.light.intensity = 0;
    for (let o of this.world.fires)
      if (distance(s, o) < 48) {
        let y = l.h(o.x, o.z);
        this.light.position.set(o.x, y + 1, o.z);
        this.light.intensity = 10 + Math.sin(t * 9);
        for (let i = 0; i < 6; i++) {
          let f = (i * 0.17 + t * 1.6) % 1;
          this.item(
            "Flame",
            o.x + 0.16 * Math.sin(i),
            y + 0.36 + f * 0.55,
            o.z + 0.16 * Math.cos(i),
            0.5 - f * 0.37,
            t,
            this.flame,
          );
          if (i < 3) {
            let q = (t * 0.38 + i * 0.333) % 1;
            this.item(
              "Smoke",
              o.x + q * 0.44,
              y + 1 + q * 2.3,
              o.z + 0.11 * Math.cos(i + t),
              0.38 + q * 0.42,
              t,
              this.smoke,
            );
          }
        }
      }
    if (!g.software) {
      for (let i = 0; i < 12; i++) {
        let a = s.x + Math.cos(t * 0.37 + i) * 6,
          b = s.z + Math.sin(t * 0.45 + i * 7) * 7,
          y = 7 - ((t * 0.67 + i * 3.649) % 7);
        this.item("Leaf", a, h + y, b, 0.095, t + i).rotation.x = i + t;
      }
    }
    this.pool.slice(this.index).forEach((m) => (m.visible = false));
    // Keep render transforms local without changing any absolute save or AI coordinates.
    const ox = Math.round(s.x / 1024) * 1024,
      oz = Math.round(s.z / 1024) * 1024;
    this.scene.position.set(-ox, 0, -oz);
    this.cam.position.x -= ox;
    this.cam.position.z -= oz;
    this.renderer.render(this.scene, this.cam);
    this.cam.position.x += ox;
    this.cam.position.z += oz;
    this.cam.updateMatrixWorld();
  }
  dispose() {
    this.world.dispose();
    for (let m of [this.skybox, this.stars, this.disc]) {
      m.geometry.dispose();
      m.material.dispose();
    }
    this.mountains.geometry.dispose();
    this.rainGeo.dispose();
    this.rainMat.dispose();
    this.flame.dispose();
    this.smoke.dispose();
    this.green.dispose();
    this.red.dispose();
    this.sun.shadow.dispose();
  }
}
