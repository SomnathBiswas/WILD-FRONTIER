import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { Mesh, Scene } from "three";
import { writeFile } from "node:fs/promises";
import { prop, surface } from "../src/models";
Object.assign(globalThis, {
  FileReader: class {
    result: ArrayBuffer;
    async readAsArrayBuffer(b: Blob) {
      this.result = await b.arrayBuffer();
      this.onloadend?.();
    }
    onloadend: () => void;
  },
});
const scene = new Scene();
for (let name of [
  "Cabin",
  "Cache",
  "Tower",
  "Camp",
  "Cave",
  "Vista",
  "Tent",
  "Bench",
  "Box",
  "Shelter",
  "Campfire",
]) {
  const geometry = prop(name).clone();
  geometry.deleteAttribute("normal");
  const mesh = new Mesh(mergeVertices(geometry), surface);
  mesh.name = name;
  scene.add(mesh);
}
const output = await new GLTFExporter().parseAsync(scene, { binary: true });
await writeFile("src/structures.glb", new Uint8Array(output as ArrayBuffer));
