// Name boards of the places (placeProps.ts): the place's name drawn on a canvas, on a ground in its brand's main
// colour where one is listed. Text only, no logos.
import * as THREE from "three";
import type { SignProp } from "../../../schema/floorplan";

export const SIGN_H = 0.36; // m
const PX = 64; // canvas height; every board counts against the phone texture budget (budget.test.ts)

const BRANDS: [RegExp, string][] = [
  [/carl/i, "#b3122a"], [/^a&w/i, "#c75b12"], [/tim hortons/i, "#a20a29"], [/starbucks/i, "#00704a"], [/subway/i, "#00703c"],
  [/dairy queen/i, "#c8102e"], [/domino/i, "#006491"], [/opa/i, "#1c5aa6"], [/jugo/i, "#4a7f24"], [/good earth/i, "#4f5b2a"],
  [/^bmo/i, "#0075be"], [/^rbc/i, "#005daa"], [/^cibc/i, "#8b1d41"], [/^scotia/i, "#c4122f"], [/^td /i, "#2a7a2a"],
];
const KINDS: Record<string, string> = { food: "#7a432b", cafe: "#4a3326", shop: "#2f4858", atm: "#34383b", gym: "#54585a", service: "#54585a" };

export const signKey = (p: SignProp) => `sign ${p.place} ${p.w} ${p.text}`;

/** One sign as a 1 x 1 plane standing on its bottom edge: instances scale it to w by SIGN_H. */
export function signParts(p: SignProp): [THREE.BufferGeometry, THREE.Material][] {
  const canvas = document.createElement("canvas");
  canvas.height = PX;
  canvas.width = Math.round((PX * p.w) / SIGN_H);
  const g = canvas.getContext("2d")!;
  g.fillStyle = BRANDS.find(([r]) => r.test(p.text))?.[1] ?? KINDS[p.place] ?? KINDS.service;
  g.fillRect(0, 0, canvas.width, PX);
  g.fillStyle = "#ffffff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "600 38px system-ui, sans-serif";
  g.fillText(p.text, canvas.width / 2, PX / 2, canvas.width - 12); // a long name is squeezed to fit
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return [[new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ map })]];
}
