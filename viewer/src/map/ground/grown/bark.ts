// Bark: the grown trees' wood takes its colour from the tree model and its cracks, plates and relief from three scans (bark.webp, made by
// models/_trees/bark.py). Snow lies along the tops of the branches.
import * as THREE from "three";
import { afterNormal, fragDecl, world } from "../../../life/glsl.ts";
import { patch, surface } from "../../../life/hooks.ts";
import { seasonU } from "../../../life/nature/trees.ts";
import { SNOW } from "../../../life/winter/snow.ts";
import { VERTEX_DECL, vertexUniforms, WOOD_VERTEX } from "./glsl.ts";

const url = new URL("./bark.webp", import.meta.url).href; // not an import: the tests run in Node, which cannot load a picture
const SIDE = 512, ROWS = 3;
/** rg: the relief's slope, b: brightness over the mean (0.5), a: height. */
export function barkTexture(redraw: () => void) {
  const data = new Uint8Array(SIDE * SIDE * 4 * ROWS).fill(128), t = new THREE.DataArrayTexture(data, SIDE, SIDE, ROWS);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = t.needsUpdate = true;
  t.anisotropy = 4;
  const ready = new THREE.ImageLoader().loadAsync(url).then((img) => {
    const c = Object.assign(document.createElement("canvas"), { width: 2 * SIDE, height: ROWS * SIDE }), g = c.getContext("2d", { willReadFrequently: true })!;
    g.drawImage(img, 0, 0);
    const px = g.getImageData(0, 0, c.width, c.height).data, at = (x: number, y: number, row: number, right: number) => px[4 * ((row * SIDE + (y & (SIDE - 1))) * 2 * SIDE + right * SIDE + (x & (SIDE - 1)))];
    for (let row = 0, j = 0; row < ROWS; row++) for (let y = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++, j += 4) {
      data[j] = 128 + (at(x - 1, y, row, 1) - at(x + 1, y, row, 1)) * 0.9;
      data[j + 1] = 128 + (at(x, y - 1, row, 1) - at(x, y + 1, row, 1)) * 0.9;
      data[j + 2] = at(x, y, row, 0), data[j + 3] = at(x, y, row, 1);
    }
    t.needsUpdate = true;
    redraw();
  });
  return { texture: t, ready };
}

const vertex = (s: THREE.WebGLProgramParametersWithUniforms) => {
  Object.assign(s.uniforms, vertexUniforms);
  s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${VERTEX_DECL}\nattribute vec2 woodSkin;\nattribute float rad;\nattribute vec4 tint;\nvarying vec2 vBark;\nvarying vec4 vTint;\nvarying float vRad, vUpY;`)
    .replace("#include <begin_vertex>", `${WOOD_VERTEX}\nvBark = woodSkin;\nvTint = tint;\nvRad = rad;\nvUpY = position.y;`);
};
export function woodShadow() {
  const m = new THREE.MeshDepthMaterial();
  m.onBeforeCompile = vertex;
  return m;
}
export function woodMaterial(bark: THREE.Texture) {
  const m = surface(new THREE.MeshLambertMaterial());
  patch(m, "bark", (s) => {
    world(s);
    vertex(s);
    Object.assign(s.uniforms, { grownBark: { value: bark }, lifeSnowy: seasonU.lifeSnowy });
    fragDecl(s, "precision highp sampler2DArray;\nuniform sampler2DArray grownBark;\nuniform float lifeSnowy;\nvarying vec2 vBark;\nvarying vec4 vTint;\nvarying float vRad, vUpY, vTreeSeed;");
    // this wood has a snow of its own (life/winter/snow.ts whitens whatever faces up)
    s.fragmentShader = s.fragmentShader.replace("#include <shadowmap_pars_fragment>", "#include <shadowmap_pars_fragment>\n#define lifeSnow 0.0")
      // the shade under a crown is lit from all round
      .replace("#include <aomap_fragment>", "#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= 1.7;");
    afterNormal(s, `
      vec4 bark = texture(grownBark, vec3(vBark, floor(vTint.a * 4.0 + 0.5)));
      float big = smoothstep(0.012, 0.09, vRad), fine = smoothstep(0.003, 0.02, vRad); // young wood is smooth
      vec3 smoothN = normal;
      {
        vec3 px = -dFdx(vViewPosition), py = -dFdy(vViewPosition); // three keeps the way to the eye there
        vec2 ux = dFdx(vBark), uy = dFdy(vBark);
        vec3 a = cross(py, normal), b = cross(normal, px), T = a * ux.x + b * uy.x, B = a * ux.y + b * uy.y;
        float len = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-12));
        vec2 slope = (bark.rg - 0.5) * 2.0 * mix(0.25, 1.35, big) * fine;
        normal = normalize(normal + (T * slope.x + B * slope.y) * len);
      }
      // lichen, damp and dust: broad patches on the bark, darker and greener at the foot
      vec2 spot = vec2(vBark.x * 0.31 + vTreeSeed * 7.0, vBark.y * 0.13 + vUpY * 0.05);
      float patchy = lifeN(spot).r, fleck = lifeN(spot * 5.3 + 0.37).g;
      vec3 wood = vTint.rgb * vTint.rgb * mix(1.0, 0.86 + 0.3 * vTreeSeed, 1.0);
      wood *= mix(1.0, 2.0 * bark.b, 0.85 * fine) * mix(1.0, mix(0.45, 1.2, smoothstep(0.2, 0.62, bark.a)), big);
      wood *= mix(0.8, 1.2, smoothstep(0.35, 0.65, patchy));
      wood = mix(wood, dot(wood, vec3(0.4, 0.5, 0.1)) * vec3(1.02, 1.1, 0.86), 0.5 * big * smoothstep(0.5, 0.68, fleck));
      wood *= mix(0.62, 1.0, smoothstep(0.0, 0.7, vUpY)) * 1.9;
      diffuseColor.rgb = wood;
      if (lifeSnowy > 0.0) {
        float up = inverseTransformDirection(smoothN, viewMatrix).y;
        // along the tops, broken here and there, and blown into the cracks of the west side
        float lies = smoothstep(0.42, 0.7, up + 0.45 * (fleck - 0.5) + 0.25 * (bark.a - 0.5) * big);
        float blown = 0.3 * big * smoothstep(0.68, 1.1, -inverseTransformDirection(smoothN, viewMatrix).x + 0.7 * (patchy - 0.5)) * smoothstep(0.42, 0.22, bark.a);
        float foot = 0.9 * smoothstep(0.1, 0.0, vUpY - 0.25 * (fleck - 0.3));
        diffuseColor.rgb = mix(diffuseColor.rgb, ${SNOW}, lifeSnowy * max(max(lies, blown), foot));
        normal = normalize(mix(normal, smoothN, lies));
      }`);
  });
  return m;
}
