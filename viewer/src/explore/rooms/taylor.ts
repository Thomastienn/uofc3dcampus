// Photo study of the Taylor Institute atrium, 2026-12-12.
// https://taylorinstitute.ucalgary.ca/about
// https://taylorinstitute.ucalgary.ca/technology-guidelines
// Suspended pods, exposed stair, teaching bays and oak tiers are illustrative.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { RoomKit } from "./kit";

const oak = [0xd89b61, 0xe8b475, 0xc88750, 0xe4a565, 0xd8945a];
const steel = 0x39414a, trim = 0xb6bec2, white = 0xfffdf5, ink = 0x283342;
const plank = (i: number) => oak[Math.abs(i) % oak.length];

/** Batch the transparent screens and the sloping metal profiles separately. */
function glazing({ add }: RoomKit) {
  const panes: THREE.BufferGeometry[] = [], beams: THREE.BufferGeometry[] = [];
  function panel(x: number, y: number, z: number, w: number, h: number, d: number, tilt = 0, metal = false) {
    const g = new THREE.BoxGeometry(w, h, d).rotateX(tilt).translate(x, y, z);
    (metal ? beams : panes).push(g);
  }
  function finish() {
    add(new THREE.Mesh(mergeGeometries(panes), new THREE.MeshBasicMaterial({
      color: 0x8bd7dd, opacity: 0.16, transparent: true, depthWrite: false,
    })));
    add(new THREE.Mesh(mergeGeometries(beams), new THREE.MeshLambertMaterial({ color: steel })));
  }
  return { panel, finish };
}
type Panel = ReturnType<typeof glazing>["panel"];

function stair({ box, block, cylinder }: RoomKit, panel: Panel) {
  const x = 2.8;
  for (let k = 0; k < 2; k++) {
    const start = -5.2 + 5.4*k, base = k * 2.3;
    for (let j = 0; j < 13; j++) {
      const z = start + (j+0.5)*0.32, y = base + (j+1)*2.3/13;
      box(steel, x, y-0.09, z, 2.34, 0.12, 0.32);
      box(plank(j), x, y-0.016, z, 2.32, 0.035, 0.34);
    }
    box(steel, x, base+2.2, start+4.78, 2.34, 0.2, 1.24);
    for (const side of [-1,1]) {
      const a = x + 1.15*side, pitch = -Math.atan2(2.3,4.16), run = Math.hypot(2.3,4.16);
      panel(a, base+1.06, start+2.08, 0.105, 0.28, run, pitch, true);
      panel(a, base+1.68, start+2.08, 0.018, 0.94, run, pitch);
      panel(a, base+2.23, start+2.08, 0.056, 0.056, run, pitch, true);
      panel(a, base+2.84, start+4.78, 0.018, 1.08, 1.24);
      box(steel, a, base+3.38, start+4.78, 0.056, 0.056, 1.24);
      for (let i=0; i<=4; i++) cylinder(trim, a, base+0.53+0.575*i, start+1.04*i, 0.018, 1.08);
    }
  }
  block(x,-2.6,2.36,5.2);
  // Landing turns into the upper gallery.
  box(steel, 3.34, 4.49, 6.12, 3.46, 0.22, 1.08);
  box(oak[0], 3.34, 4.36, 6.12, 3.46, 0.09, 1.08);
  panel(3.34,5.14,6.65,3.46,1.08,0.018);
  box(steel,3.34,5.68,6.65,3.46,0.056,0.056);
  panel(1.64,5.14,6.12,0.018,1.08,1.08);
  box(steel,1.64,5.68,6.12,0.056,0.056,1.08);
  box(steel, 3.95, 1.12, -0.42, 0.16, 2.24, 0.16);
  // Low wooden bench alongside the stair.
  for (let j=0; j<5; j++) box(plank(j), 1.08, 0.05+j*0.092, -2, 0.82, 0.09, 6.4);
  block(1.08,-2,0.82,6.4);
}

function pod({ box, cylinder }: RoomKit, panel: Panel, x: number, y: number, z: number) {
  box(ink, x, y-0.27, z, 4.96, 0.52, 3.96);
  for (let i=0; i<20; i++) box(plank(i), x, y-0.55, z-1.9+0.2*i, 5, 0.05, 0.185);
  for (const s of [-1,1]) {
    for (let i=0; i<4; i++) {
      box(plank(i), x, y-0.49+0.15*i, z+2*s, 5, 0.137, 0.055);
      box(plank(i+1), x+2.5*s, y-0.49+0.15*i, z, 0.055, 0.137, 4);
    }
    panel(x, y+0.54, z+2*s, 5, 1.08, 0.024);
    panel(x+2.5*s, y+0.54, z, 0.024, 1.08, 4);
    box(trim, x, y+1.08, z+2*s, 5, 0.036, 0.042);
    box(trim, x+2.5*s, y+1.08, z, 0.042, 0.036, 4);
    for (const d of [-1,1]) {
      cylinder(trim,x+2.34*s,(11+y)/2,z+d*1.83,0.024,11-y);
      cylinder(white,x+s*1.5,y-0.59,z+d*1.24,0.115,0.035);
      box(ink,x+s*0.7,y+0.48,z+d*0.84,0.54,0.1,0.54);
      box(ink,x+s*0.7,y+0.78,z+d*1.09,0.54,0.64,0.06);
    }
  }
  box(white, x, y+0.76, z, 2.5, 0.075, 1.2);
}

function teachingBays({ box, block, cylinder }: RoomKit, panel: Panel) {
  for (const z of [-10, -3, 4, 11]) {
    panel(5.15, 1.7, z, 0.025, 3.4, 6.9);
    box(steel, 5.15, 1.7, z-3.45, 0.09, 3.4, 0.08);
    block(5.15, z, 0.08, 6.95);
    box(oak[0], 8.77, 1.74, z, 0.18, 3.48, 4.6);
    box(ink, 8.62, 1.75, z, 0.14, 1.25, 2.25);
    box(white, 6.93, 0.78, z, 1.06, 0.065, 4.4);
    for (const dz of [-1.65,1.65]) box(steel,6.93,0.38,z+dz,0.86,0.76,0.08);
    for (const s of [-1,1]) for (let j=-1; j<=1; j++) {
      const x = 6.93+s*0.87, b = z+j*1.24;
      box(0x53848b,x,0.47,b,0.48,0.1,0.54);
      box(0x687680,x+s*0.22,0.78,b,0.055,0.58,0.54);
      cylinder(steel,x,0.23,b,0.044,0.46);
      cylinder(steel,x,0.04,b,0.22,0.05);
    }
    for (let i=0; i<3; i++) box(white,7,3.42,z-2.1+2.1*i,2.65,0.08,0.18);
  }
}

export function taylor(kit: RoomKit) {
  const { box, block, cylinder } = kit;
  const { panel, finish } = glazing(kit);
  for (const [x,y,z,power] of [[-3,3.45,2,17],[0,3,-10,32],[6.8,2.85,4,19],[6.8,2.85,-3,19]]) {
    const light = new THREE.PointLight(0xfff5e3,power,9);
    light.position.set(x,y,z);
    kit.add(light);
  }
  box(0xd7d5ce,0,-0.11,0,19,0.22,36);
  box(white,0,11.1,0,19,0.2,36);
  box(0xece4d9,7,4.02,0,4,1.02,36);
  box(oak[1],5.04,4.29,0,0.15,0.49,36);
  for (const s of [-1,1]) {
    box(white,9*s,5.5,0,0.2,11,36);
    block(9*s,0,0.2,36);
    block(0,18*s,18,0.2);
    box(0xb5d9e8,0,5.4,19*s,20,12,0.2);
    for (let i=-6; i<=6; i++) box(steel,i*1.5,5.5,18*s,0.07,11,0.08);
    for (let i=0; i<5; i++) box(trim,0,0.05+i*2.25,18*s,18,0.085,0.08);
    for (let i=-5; i<=5; i++) {
      const z = i*3.2;
      box(white,5.08*s,7.8,z,0.24,6.4,0.21);
      panel(5.08*s,7.8,z+1.6,0.02,6.4,3.18);
      box(white,4.95*s,7.4,z,0.34,0.23,3.2);
      box(white,2.8*s,10.85,z,0.18,0.2,2.96);
      if (i%2 === 0) {
        box(steel,5.06*s,2.3,z,0.18,4.6,0.18);
        block(5.06*s,z,0.18,0.18);
      }
    }
  }
  box(white,-7,4.35,0,4,0.5,36);
  for (let i=-4; i<=4; i++) {
    const z = i*3.3;
    box(0xf6f2e8,-7.1,2.05,z,0.2,4.1,3.3);
    block(-7.1,z,0.2,3.3);
    cylinder(trim,-5.9,3.6,z,0.012,1.1);
    cylinder(white,-5.9,2.96,z,0.10,0.28);
    for (let j=0; j<3; j++) {
      cylinder(ink,-6.18,0.18,z+j*0.78,0.32,0.36);
      cylinder([0x438696,0xad6454,0x4d5960][j],-6.18,0.4,z+j*0.78,0.35,0.16,32);
      block(-6.18,z+j*0.78,0.62,0.62);
    }
  }
  // Stepped oak seating beyond the bridge and a glazed entrance underneath.
  for (let j=0; j<10; j++) {
    box(plank(j),-0.8,3.12+j*0.16,-11-j*0.65,7,0.68+j*0.32,0.65);
    box(ink,-0.8,3.45+j*0.32,-10.67-j*0.65,7,0.018,0.03);
  }
  for (let i=0; i<18; i++) box(plank(i),-5.35,0.09+i*0.18,-11-i*0.32,1.85,0.18,0.32);
  block(-5.35,-13.75,1.85,5.76);
  for (const x of [-4.2,2.6]) box(steel,x,1.39,-10.8,0.16,2.78,0.16);
  // Recessed glass doors beneath the seating.
  for (let i=-2; i<=2; i++) {
    const x = -0.8+i*1.22;
    panel(x,1.42,-12.1,1.22,2.84,0.03);
    box(steel,x-0.61,1.42,-12.1,0.08,2.84,0.09);
    for (const y of [0.09,1.1,2.32]) box(trim,x,y,-12.04,1.22,0.085,0.06);
  }
  box(steel,0,4.36,-7.7,10.5,0.4,2.7);
  panel(0,5.12,-6.36,10.5,1.12,0.028);
  box(trim,0,5.69,-6.36,10.5,0.048,0.05);
  for (let i=0; i<12; i++) box(plank(i),0,4.14,-8.9+i*0.22,10.5,0.08,0.2);
  pod(kit,panel,-2.64,4.6,2.4);
  pod(kit,panel,1.94,7.64,-3.6);
  pod(kit,panel,-3.44,7.64,-10.9);
  stair(kit,panel);
  teachingBays(kit,panel);
  finish();
  return { x: -3.35, z: 10.8, bearing: 0.29 };
}
