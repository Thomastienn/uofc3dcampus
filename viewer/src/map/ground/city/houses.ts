// Calgary round campus on High, past where surroundings.ts ends: every building of the City's LiDAR survey (scripts/fetch_city_buildings.py) as a
// box under its roof, as flight simulators stand a city on an aerial photo. Without them the far city was a flat picture with an edge, like a table top.
// Places, sizes, heights and roof pitches are real, roofs take the photo's colours; what the walls are made of no source says, so they are plain tones.
import * as THREE from "three";
import { fragDecl, world } from "../../../life/glsl.ts";
import { patch, surface } from "../../../life/hooks.ts";
import { u as grade } from "../../../life/light/grade.ts";
import { satUniforms } from "../satellite.ts";
import { SAT_GLSL } from "../satelliteGlsl.ts";
import { blockMeshes, readBlocks } from "./blocks.ts";

/** A house: x and z of half its sides, y: 0 the ground, 1 the eaves, 2 the ridge. Roof faces have y 1 in their normal. */
function shape() {
  const pos: number[] = [], nor: number[] = [], index: number[] = [];
  const face = (n: number[], ...p: number[][]) => {
    const i = pos.length / 3;
    for (const q of p) pos.push(...q), nor.push(...n);
    for (let k = 2; k < p.length; k++) index.push(i, i + k - 1, i + k);
  };
  for (const s of [1, -1]) {
    face([0, 0, s], [-s, 0, s], [s, 0, s], [s, 1, s], [-s, 1, s]);
    face([s, 0, 0], [s, 0, s], [s, 0, -s], [s, 1, -s], [s, 2, 0], [s, 1, s]);
    face([0, 1, s], [-s, 1, s], [s, 1, s], [s, 2, 0], [-s, 2, 0]);
  }
  return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)).setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)).setIndex(index);
}

const VERTEX = `attribute vec4 cityAt, cityOwn; // x, z, ground, angle; length, width, height at the eaves, rise of the roof
varying vec3 vCity; // 1 on a roof; m over the ground; the building's own number
varying vec2 vWall; // m along the wall, and how high the building is
#include <common>`;
function material() {
  const m = surface(new THREE.MeshLambertMaterial());
  patch(m, "cityHouses", (s) => {
    world(s);
    Object.assign(s.uniforms, satUniforms, { cityDark: grade.cfDark });
    fragDecl(s, SAT_GLSL);
    s.vertexShader = s.vertexShader.replace("#include <common>", VERTEX)
      .replace("#include <beginnormal_vertex>", `float cityTurn = cityAt.w * ${Math.PI / 256};
      vec2 along = vec2(cos(cityTurn), sin(cityTurn)), over = vec2(-along.y, along.x);
      vec4 citySides = cityOwn * vec4(0.05, 0.05, 0.1, 0.1);
      vec3 cityN = normal.y > 0.5 ? normalize(vec3(0.0, citySides.y, normal.z * citySides.w)) : normal;
      vec3 objectNormal = vec3(along.x * cityN.x + over.x * cityN.z, cityN.y, along.y * cityN.x + over.y * cityN.z);`)
      .replace("#include <begin_vertex>", `float cityUp = position.y < 0.5 ? -4.0 : citySides.z + step(1.5, position.y) * citySides.w;
      vec2 cityP = cityAt.xy * 0.25 + along * position.x * citySides.x + over * position.z * citySides.y;
      vec3 transformed = vec3(cityP.x, cityAt.z * 0.1 + cityUp, cityP.y);
      vWall = vec2(normal.x == 0.0 ? position.x * citySides.x : position.z * citySides.y + 500.0, citySides.z);
      vCity = vec3(normal.y, cityUp, fract(sin(dot(cityAt.xy, vec2(12.9898, 78.233))) * 43758.5453));`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vCity;\nvarying vec2 vWall;\nuniform float cityDark;")
      .replace("vec3 lifeBase = diffuseColor.rgb;", `vec3 lifeBase = vec3(0.5); // no lawn or road, whatever its colour
      if (vCity.x > 0.5) {
        diffuseColor.rgb = cfSatFarOn > 0.5 ? cfSatLit(texture2D(cfSatFar, (vLifeW.xz - cfSatFarBounds.xy) / cfSatFarBounds.zw).rgb) : vec3(0.3);
      } else {
        float k = vCity.z * 4.0;
        diffuseColor.rgb = k < 1.0 ? vec3(0.5, 0.47, 0.41) : k < 2.0 ? vec3(0.4, 0.36, 0.29) : k < 3.0 ? vec3(0.34, 0.34, 0.34) : vec3(0.3, 0.24, 0.19);
        if (vWall.y > 10.0) { // windows, made up as the lit ones: rows of them, and three of four towers all glass; from afar only their share of the wall
          float glassy = step(40.0, vWall.y) * step(fract(k * 7.3), 0.75), wide = mix(0.3, 0.46, glassy), tall = mix(0.24, 0.42, glassy);
          vec2 w = vec2(vWall.x / 3.0, vCity.y / 3.5), px = fwidth(w), f = abs(fract(w) - 0.5);
          float pane = mix(step(f.x, wide) * step(f.y, tall), 4.0 * wide * tall, smoothstep(0.3, 0.8, max(px.x, px.y)));
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.05, 0.065, 0.08), vec3(0.09, 0.13, 0.17), fract(k * 3.1)), pane);
        }
        diffuseColor.rgb *= mix(0.55, 1.0, smoothstep(0.0, 3.5, vCity.y)); // the foot of a wall sees less sky
      }`)
      // which windows are lit is made up, as on the painted downtown (life/light/horizon.ts). Seen from afar each stands for a few, so that they stay points
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      if (cityDark > 0.0 && vCity.x < 0.5 && vWall.y > 10.0) {
        vec2 w = vec2(vWall.x / 3.0, vCity.y / 3.5);
        float many = exp2(ceil(log2(max(1.0, 1.5 * max(fwidth(w.x), fwidth(w.y))))));
        vec2 room = floor(w / many), f = abs(fract(w / many) - 0.5);
        float lit = step(0.66, fract(sin(dot(room + vCity.z * 91.0, vec2(12.9898, 78.233))) * 43758.5453)) * step(max(f.x, f.y), many > 1.5 ? 0.5 : 0.32);
        totalEmissiveRadiance += cityDark * lit * vec3(1.0, 0.72, 0.42) * 1.8;
      }`);
  });
  return m;
}

/** The buildings of the file as meshes, standing at y. */
export const cityHouses = (file: ArrayBuffer, y: (x: number, z: number) => number) =>
  blockMeshes(readBlocks(file, 12, y, (v, o) => {
    const [l, w, h] = [4, 6, 8].map((b) => v.getUint16(o + b, true)), rise = v.getUint8(o + 11);
    return { own: [v.getUint8(o + 10), l, w, h, rise], high: (h + rise) / 10, size: Math.max(l, h + rise) / 10 };
  }), { g: shape() }, material(), "city houses");
