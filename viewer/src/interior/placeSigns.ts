// Name boards of the places (placeProps.ts): the place's name drawn on a canvas, on a ground in its brand's main
// colour where one is listed. Text only, no logos.
import * as THREE from "three";
import type { SignProp } from "../../../schema/floorplan";
import { brandColour } from "./foodProps.ts";

export const SIGN_H = 0.36; // m
const PX = 64; // canvas height; every board counts against the phone texture budget (budget.test.ts)

const KINDS: Record<string, string> = { food: "#7a432b", cafe: "#4a3326", shop: "#2f4858", atm: "#34383b", gym: "#54585a", service: "#54585a" };

export const signKey = (p: SignProp) => `sign ${p.place} ${p.w} ${p.text}`;

/** One sign as a 1 x 1 plane standing on its bottom edge: instances scale it to w by SIGN_H. */
export function signParts(p: SignProp): [THREE.BufferGeometry, THREE.Material][] {
  const canvas = document.createElement("canvas");
  canvas.height = PX;
  canvas.width = Math.round((PX * p.w) / SIGN_H);
  const g = canvas.getContext("2d")!;
  g.fillStyle = brandColour(p.text) ?? KINDS[p.place] ?? KINDS.service;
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
