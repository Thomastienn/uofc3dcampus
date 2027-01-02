import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { glossy } from "../../../life/movers/cars/paint.ts";
import { CLAD_GLSL, cladWalls, SHINGLES } from "./cladding.ts";

const shaderOf = (m: THREE.Material, more = "") => {
  const { vertexShader, fragmentShader } = THREE.ShaderLib.standard, s = { vertexShader, fragmentShader: more + fragmentShader, uniforms: {} } as THREE.WebGLProgramParametersWithUniforms;
  m.onBeforeCompile(s, null as unknown as THREE.WebGLRenderer);
  return s;
};
// The app does not report a shader that fails to build: it draws nothing. `long` as a name once took every wall round campus away.
const RESERVED = /\b(?:float|int|vec[234]|bool)\s+(?:\w+\s*=[^;]*?,\s*)*(long|short|half|fixed|input|output|sample|filter|active|common|partition|superp|cast|using|template|this|union|enum|typedef|goto|inline|public|static|extern|external|interface|noinline|double|unsigned|resource|sizeof|namespace)\b/;

test("a wall is clad by its kind and height, in names GLSL allows", () => {
  const m = new THREE.MeshStandardMaterial();
  cladWalls(m);
  const s = shaderOf(m);
  assert.match(s.vertexShader, /vClad = uv;/);
  assert.match(s.fragmentShader, /cladWall\(diffuseColor\.rgb, vClad\.x, vClad\.y/);
  for (const code of [CLAD_GLSL, SHINGLES, s.fragmentShader]) assert.doesNotMatch(code, RESERVED);
});

test("a car's lamps and dust are drawn from its own frame, so they move with it", () => {
  const s = shaderOf(glossy(new THREE.MeshStandardMaterial(), { value: 1 }), "vec3 cfMirror(vec3 p, vec3 d) { return d; }\n");
  assert.match(s.vertexShader, /vCar = position;/);
  const used = s.fragmentShader.slice(s.fragmentShader.indexOf("if (cfGloss > 0.5)"), s.fragmentShader.indexOf("#include <normal_fragment_begin>"));
  assert.ok(used.includes("vTail") && !used.includes("vLifeW"), "the dust stays on the car");
  assert.doesNotMatch(used, RESERVED);
});
