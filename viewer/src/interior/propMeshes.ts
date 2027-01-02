// Interior props at runtime (bake.ts props.json, planProps/props.ts): models/_interior glbs, plus stairs, seating and rings built here,
// instanced per kind, material and CELL square, and restacked with their floors.
import * as THREE from "three";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import type { BoxProp, Prop, SignProp } from "../../../schema/floorplan";
import { once } from "../bin";
import { SHELL_H, WALL_H } from "../campus/building";
import { loadGlb } from "../campus/exterior";
import { low } from "../campus/plan/floorBatch";
import { buildingId } from "../campus/floors";
import type { BuiltFloor, CampusScene } from "../campus/scene";
import { indoorModel } from "../explore/indoor/carve";
import { compiled } from "../explore/indoor/toGpu";
import { cell } from "../geometry";
import { patch } from "../life/hooks";
import type { Stage } from "../stage";
import { shadeMat, shadeUnder } from "./contact";
import { leonPanels, leonWall } from "./leon";
import { signBoards } from "./placeSigns";
import { ROOM_MODELS } from "./roomProps";
import { stairPieces } from "./stair";
import { levelPieces } from "./steps";

export const STOREY = 4; // m, stair rise at explode 1 (floor heights come from layout.json)
const centredBox = new THREE.BoxGeometry(1, 1, 1);
const unitBox = centredBox.clone().translate(0, 0.5, 0); // origin at the bottom centre
const GUARD = 1.07; // m, guard height around a void (REFERENCE.md 4)
const SEAT_C = "#5f6b78";
const SEAT = 0.54; // m, seat centres along a seating row (REFERENCE.md 10)
type Parts = [THREE.BufferGeometry, THREE.Material][];
/** Lecture seat on a pedestal, facing -z (rows rise along +z, away from the stage). */
const seat = (() => {
  // the padded shell seen from its side (z, y): the front edge, the pan, the bend and the back, a hand thick
  const line = new THREE.SplineCurve([[-0.25, 0.42], [-0.2, 0.455], [0.04, 0.44], [0.15, 0.49], [0.2, 0.62], [0.27, 0.92]].map(([z, y]) => new THREE.Vector2(z, y)));
  const side = (s: number) => line.getPoints(9).map((p, i) => p.add(line.getTangent(i / 9).rotateAround(new THREE.Vector2(), Math.PI / 2).multiplyScalar(s)));
  const shell = new THREE.ExtrudeGeometry(new THREE.Shape([...side(-0.028), ...side(0.028).reverse()]), { depth: 0.48, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(0.24, 0, 0);
  return mergeGeometries([toCreasedNormals(shell, 0.9), new THREE.BoxGeometry(0.08, 0.41, 0.08).translate(0, 0.205, 0.05).toNonIndexed()]);
})();
const lambert = (color: number, o: THREE.MeshLambertMaterialParameters = {}): THREE.Material => new THREE.MeshLambertMaterial({ color, ...o });
/** Procedural kinds, instanced like the glbs; colours from models/_interior/REFERENCE.md. */
const PARTS: Record<string, Parts> = {
  tier: [[unitBox, lambert(0x8e9196)]],
  seat: [[seat, lambert(0xffffff)]], // in the colour photos show, else SEAT_C
  shaft: [[unitBox, lambert(0xa8a8a3)]],
  guard: [[unitBox, lambert(0x9fc4c8, { transparent: true, opacity: 0.3, depthWrite: false })]],
  cap: [[unitBox, lambert(0xb5b8ba)]],
  // stairPieces boxes, centred
  step: [[centredBox, lambert(0xa8a8a3)]],
  nosing: [[centredBox, lambert(0x4a4d50)]],
  landing: [[centredBox, lambert(0x9c958c)]],
  rail: [[centredBox, lambert(0x4a4d50)]],
  line: [[unitBox, lambert(0x3f6c99)]],
  // levelPieces boxes, centred: small steps, ramps and handrails on the flat floor
  tread: [[centredBox, lambert(0xa8a8a3)]],
  tread_edge: [[centredBox, lambert(0x4a4d50)]], // not "nosing": stair parts stretch with the floor spacing
  ramp: [[centredBox, lambert(0x9aa3a8)]],
  ramp_end: [[centredBox, lambert(0xc9a227)]],
  handrail: [[centredBox, lambert(0x4a4d50)]],
  paint: [[unitBox, lambert(0xffffff)]], // 1 m boxes (authored.ts), coloured per instance
};
/** Far door: door.glb's bounds as one box (12 triangles, not 128), in its birch leaf colour; 15k doors are most of the props' triangles. */
const farDoor: Parts = [[new THREE.BoxGeometry(1.02, 2.19, 0.215).translate(0, 1.095, -0.0325), lambert(0xb98a5a)]];
const DOOR_FAR = 200; // m from a square's bounds: farther, its doors draw as farDoor
/** Glbs under /models/_interior the plan's own props draw with; item models load as props.json names them. */
const KIT = ["door", "entrance", "elevator", "pillar_square", "pillar_round", "washroom_sign"];
/** Stair pieces rise one storey, so they stretch with the floor spacing. */
const STRETCH = new Set(["step", "nosing", "landing", "rail"]);
/** Parts of the building itself: drawn at every graphics level, with "Indoor furniture" off too. */
const FIXED = new Set([...KIT, ...STRETCH, "shaft", "guard", "cap", "tread", "tread_edge", "ramp", "ramp_end", "handrail"]);

/** No shade on the floor under these: boxes stretched to what they stand for, and what stands on a counter. */
const SHADELESS = new Set(["tier", "line", "paint", "mh_case_top", "register"]);

/** Instances sharing one matrix list: `base` holds their matrices relative to their floor, which restackProps follows;
 * `own`: those floors, each once; `shaft`: as high as the walls where they are cut low; `aloft`: of a stair over other rooms, left out there to show them; `tint` their colours, for tinted kinds. */
interface PropSet { k: string; ims: THREE.InstancedMesh[]; base: Float32Array; floors: BuiltFloor[]; own: BuiltFloor[]; stretch: boolean; shaft: boolean; aloft: boolean; tint?: Float32Array }

/** Explore leaves out the props its own scenery replaces (explore/indoor/floor.ts): those of floor f at x, z; `k`: the kind, or the part of a stair or steps. Set before the next restack. */
export const propMask = new Set<(f: BuiltFloor, x: number, z: number, k: string) => boolean>();

/** How high the stair with a piece at x, z climbs, for the floors walked in Explore that have one that is not STOREY. Set as propMask is. */
export const stairRise = new Map<BuiltFloor, (x: number, z: number) => number | undefined>();

/** How much higher than its floor a prop at x, z stands, for the floors walked in Explore that slope. Set as propMask is. */
export const propLift = new Map<BuiltFloor, (x: number, z: number) => number>();

/** 1 while one walks inside: the props are lit by the rooms' own lamps then, as bright as the walls (explore/indoor/surfaces), day and night,
 * and not by the sun and sky, which know no roof. 0 on the map. */
export const roomLight = { value: 0 };
/** `thing`: furniture, lit from the ceiling: tops lightest, undersides in shade, and one side a little lighter than the next, or its corners do not show.
 * Not the walls: those must match the plan's own beside them. */
export const lampLit = (m: THREE.Material, thing = false) => patch(m, thing ? "roomLightThing" : "roomLight", (s) => {
  s.uniforms.cfRoomLight = roomLight;
  s.fragmentShader = s.fragmentShader
    .replace("#include <common>", "#include <common>\nuniform float cfRoomLight;")
    .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
      vec3 cfUp = transformDirectionByInverseViewMatrix(normal, viewMatrix);
      vec3 cfRoomLit = (${thing ? "0.92 + (cfUp.y > 0.0 ? 0.26 : 0.4) * cfUp.y + 0.1 * dot(cfUp.xz, vec2(0.55, 0.83))" : "1.0 + 0.2 * cfUp.y"}) * diffuseColor.rgb + totalEmissiveRadiance;`)
    // past the outdoors' film and tone curves (life/light/grade.ts), which make colours darker and stronger: they stay those of the photos
    .replace("#include <colorspace_fragment>", `gl_FragColor.rgb = mix(gl_FragColor.rgb, cfRoomLit, cfRoomLight);
      #include <colorspace_fragment>`);
});

/** `hidden(code)`: the building's exterior model (opaque) is shown, so its props are left out. */
export function propMeshes({ renderer, scene, camera, redraw, part, invalidateAO }: Stage, campus: CampusScene, hidden: (code: string) => boolean) {
  // lazy: every building with props has an opaque exterior, so skip fetching props.json (3.7 MB) and ~30 interior glbs
  // until an interior is actually opened (or a route asks for stairs)
  const getProps = once<Record<string, Prop[]>>("/props.json");
  const kitCbs: ((k: Record<string, Parts>) => void)[] = [];
  let kitP: Promise<Record<string, Parts>> | null = null;
  /** The KIT glbs and every item model of props.json (copied by models.ts), loaded once: each glb's meshes merged per material. */
  const getKit = () => (kitP ??= getProps().then((all) => {
    const items = Object.values(all).flat().flatMap((p) => (p.kind === "item" && !PARTS[p.model] ? [p.model] : []));
    return Promise.all([...new Set([...KIT, ...items])].map(async (n) => {
      const root = await loadGlb(`/models/_interior/${n}.glb`);
      root.updateMatrixWorld();
      const by = new Map<THREE.Material, THREE.BufferGeometry[]>();
      root.traverse((o) => {
        const m = o as THREE.Mesh, mat = m.material as THREE.Material;
        if (m.isMesh) indoorModel(mat), by.set(mat, [...(by.get(mat) ?? []), m.geometry.clone().applyMatrix4(m.matrixWorld)]);
      });
      return [n, [...by].map(([mat, gs]) => [mergeGeometries(gs), mat])] as [string, Parts];
    }));
  }).then(Object.fromEntries).then((k) => { for (const cb of kitCbs.splice(0)) cb(k); return k; }).catch((e) => {
    kitP = null; // a dropped connection: the next ask tries again
    throw e;
  }));

  const propSets: PropSet[] = [], shades: THREE.InstancedMesh[] = [];
  /** The places' name boards (placeSigns.ts): one mesh, and the floor of each board. */
  let signs: { boards: ReturnType<typeof signBoards>; floors: BuiltFloor[] } | null = null;
  /** Leon the frog's panels (leon.ts) on one stair. */
  let leon: ReturnType<typeof leonWall<BuiltFloor>> | null = null;
  let loaded: Promise<void> | null = null;

  /** Every floor's props (bake.ts props.json), loaded once for the whole campus: one instanced mesh per kind, material and
   * CELL-metre square, so they cost a few hundred draw calls. Rings: a shaft becomes one full-storey wall per edge, a void
   * a glass guard with a steel cap; a stair becomes its stairPieces boxes. */
  async function loadProps() {
    const [all, glbs]: [Record<string, Prop[]>, Record<string, Parts>] = await Promise.all([getProps(), getKit()]);
    const at = new Map<string, { k: string; aloft: boolean; m: number[]; floors: BuiltFloor[]; c: string[] }>();
    const m = new THREE.Object3D();
    let floor: BuiltFloor;
    const boards: SignProp[] = [], boardFloors: BuiltFloor[] = [];
    const stairs: { f: BuiltFloor; p: BoxProp }[] = [];
    const add = (k: string, mx: THREE.Matrix4, c?: string, aloft = false) => {
      const key = ROOM_MODELS.has(k) ? k : `${k} ${aloft} ${cell(mx.elements[12], mx.elements[14])}`;
      const set = at.get(key) ?? at.set(key, { k, aloft, m: [], floors: [], c: [] }).get(key)!;
      if (c) set.c[set.floors.length] = c;
      set.m.push(...mx.elements);
      set.floors.push(floor);
    };
    const put = (k: string, x: number, y: number, z: number, rot: number, sx = 1, sy = 1, sz = 1, c?: string) => {
      m.position.set(x, y, z);
      m.rotation.set(0, rot, 0);
      m.scale.set(sx, sy, sz);
      m.updateMatrix();
      add(k, m.matrix, c);
    };
    for (const f of [...campus.buildings()].flatMap((b) => b.floors)) {
      floor = f;
      for (const p of all[f.id] ?? []) {
        if ("ring" in p) {
          p.ring.forEach(([ax, az], i) => {
            const [bx, bz] = p.ring[(i + 1) % p.ring.length];
            const x = (ax + bx) / 2, z = (az + bz) / 2, rot = Math.atan2(az - bz, bx - ax), l = Math.hypot(bx - ax, bz - az);
            if (p.kind === "shaft") put("shaft", x, 0, z, rot, l, SHELL_H, 0.15);
            else put("guard", x, 0, z, rot, l, GUARD, 0.02), put("cap", x, GUARD, z, rot, l + 0.05, 0.05, 0.05);
          });
          continue;
        }
        if (p.kind === "item") {
          for (let i = 0, n = p.n ?? 1; i < n; i++) {
            const o = (i - (n - 1) / 2) * (p.step ?? 0);
            put(p.model, p.x + Math.cos(p.rot) * o, p.y ?? 0, p.z - Math.sin(p.rot) * o, p.rot, p.w, p.h, p.d, p.c);
          }
          continue;
        }
        if (p.kind === "sign") {
          boards.push(p);
          boardFloors.push(f);
          continue;
        }
        if (p.kind === "line") {
          put("line", p.x, 0, p.z, p.rot, p.w, 0.03, p.d);
          continue;
        }
        const { x, z, rot, w = 1, d = 1 } = p;
        if (p.kind === "stair" || p.kind === "steps" || p.kind === "ramp" || p.kind === "rail") {
          if (p.kind === "stair") stairs.push({ f, p });
          const turn = p.kind === "stair" ? new THREE.Matrix4() : new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, z); // a stair's pieces are in the world
          for (const s of p.kind === "stair" ? stairPieces(p, STOREY) : levelPieces(p.kind, w, d, p.treads)) {
            m.position.set(s.x, s.y, s.z);
            m.rotation.set(-(s.pitch ?? 0), s.rot ?? 0, 0, "YXZ");
            m.scale.set(s.w, s.h, s.d);
            m.updateMatrix();
            add(s.part, m.matrix.premultiply(turn), undefined, !!p.tiers && s.y > WALL_H);
          }
        } else if (p.kind === "seating") {
          const y = p.y ?? 0, n = Math.max(1, Math.round(w / SEAT));
          if (y > 0) put("tier", x, 0, z, rot, w, y, d); // a step from the floor up to its row
          for (let i = 0; i < n; i++) {
            const o = (i - (n - 1) / 2) * SEAT;
            put("seat", x + Math.cos(rot) * o, y, z - Math.sin(rot) * o, rot, 1, 1, 1, p.c ?? SEAT_C);
          }
        } else if (p.kind === "pillar") put(p.round ? "pillar_round" : "pillar_square", x, 0, z, rot, w, SHELL_H, d);
        // door.glb's leaf is centred 0.048 m off its frame line: move it across the (zero-thickness) wall so both sides see it (0.04, not 0.048, keeps the lite glass off the wall plane)
        else if (p.kind === "door") put("door", x + Math.sin(rot) * 0.04, 0, z + Math.cos(rot) * 0.04, rot);
        else if (p.kind === "elevator") put("elevator", x + (Math.sin(rot) * d) / 2, 0, z + (Math.cos(rot) * d) / 2, rot); // the glb stands on the door wall
        else put(p.kind === "washroom" ? "washroom_sign" : p.kind, x, 0, z, rot);
      }
    }
    const made: PropSet[] = [], homes: [THREE.InstancedMesh, THREE.Object3D][] = [];
    for (const { k, aloft, m, floors, c } of at.values()) {
      const shared = new THREE.InstancedBufferAttribute(new Float32Array(m.length), 16); // one upload for all the kind's materials
      const parts = k === "door" ? [...glbs.door, ...farDoor] : [...glbs[k] ?? PARTS[k]];
      const under = FIXED.has(k) || SHADELESS.has(k) ? undefined : shadeUnder(parts.map(([geo]) => geo), k === "seat" ? 0.12 : undefined); // a seat's stays on its step
      if (under) parts.push([under, shadeMat]);
      const tint = c.length ? new Float32Array(floors.flatMap((_, i) => new THREE.Color(c[i] ?? "#ffffff").toArray())) : undefined;
      const colours = tint && new THREE.InstancedBufferAttribute(tint.slice(), 3);
      const ims = parts.map(([geo, mat]) => {
        const im = Object.assign(new THREE.InstancedMesh(geo, mat, floors.length), { instanceMatrix: shared, instanceColor: colours ?? null, name: "props", matrixAutoUpdate: false }); // at the origin for good
        if (k === "door") im.userData.far = mat === farDoor[0][1];
        homes.push([im, FIXED.has(k) ? scene : part("indoor")]);
        return im;
      });
      made.push({ k, ims, base: new Float32Array(m), floors, own: [...new Set(floors)], stretch: STRETCH.has(k), shaft: k === "shaft", aloft, tint });
    }
    const things = new Set(homes.filter(([, home]) => home !== scene).map(([im]) => im.material)); // the models share one with the doors; the shafts' own is lit as the walls are
    for (const m of new Set(homes.map(([im]) => im.material as THREE.Material))) if (m !== shadeMat) lampLit(m, things.has(m));
    shades.push(...homes.flatMap(([im]) => im.material === shadeMat ? [im] : []));
    // their shaders first: left to the frame that shows them, they hold it up for a tenth of a second each
    await compiled({ renderer, scene, camera }, Object.assign(new THREE.Group(), { children: homes.map(([im]) => im) }));
    propSets.push(...made);
    for (const [im, home] of homes) home.add(im);
    if (boards.length) {
      signs = { boards: signBoards(boards), floors: boardFloors };
      part("indoor").add(signs.boards.mesh);
    }
    const panels = leonPanels(stairs);
    if (panels.length) part("indoor").add((leon = leonWall(panels)).mesh), lampLit(leon.mesh.material as THREE.Material);
    restack = true;
    redraw();
  }

  /** door.glb near the camera, farDoor beyond DOOR_FAR. */
  function doorDetail() {
    for (const { ims } of propSets) {
      if (!ims.some((im) => im.userData.far)) continue;
      const near = ims[0].boundingSphere!.distanceToPoint(camera.position) < DOOR_FAR;
      for (const im of ims) im.visible = im.count > 0 && near !== !!im.userData.far;
    }
  }

  /** Set when floors move or hide or exteriors toggle: the next frame restacks the props, once however many changes came. */
  let restack = false;
  /** World matrices of all props from their floors: lifted with the floor spacing, left out while their floor is hidden
   * or their building's exterior model (opaque) is shown around them. */
  function restackProps() {
    restack = false;
    const seen = new Map<BuiltFloor, boolean>(); // per floor, not per prop: a floor has hundreds
    // not cut away by showFloor, or unseen
    const shown = (f: BuiltFloor) => seen.get(f) ?? seen.set(f, f.group.visible && !hidden(buildingId(f.id))).get(f)!;
    signs?.boards.place((i) => (shown(signs!.floors[i]) ? campus.y(signs!.floors[i]) : null));
    leon?.place((f) => (shown(f) ? campus.y(f) : null));
    const cut = new Set([...campus.buildings()].flatMap((b) => b.floors).filter((f) => low(f.group)));
    const masks = [...propMask];
    for (const { k, ims, base, floors, own, stretch, shaft, aloft, tint } of propSets) {
      // an empty set (its floors behind their exterior models: most of the campus) still costs its draw set-up, so hide it
      if (!own.some(shown)) {
        for (const im of ims) (im.count = 0), (im.visible = false), (im.boundingSphere ??= new THREE.Sphere());
        continue;
      }
      const colours = ims[0].instanceColor;
      const a = ims[0].instanceMatrix.array as Float32Array;
      let n = 0;
      floors.forEach((f, i) => {
        if (!shown(f) || aloft && cut.has(f) || masks.some((hide) => hide(f, base[16 * i + 12], base[16 * i + 14], k))) return;
        const o = 16 * n++;
        a.set(base.subarray(16 * i, 16 * i + 16), o);
        if (tint) colours!.array.set(tint.subarray(3 * i, 3 * i + 3), (3 * o) / 16);
        if (stretch) {
          const rise = stairRise.get(f)?.(base[16 * i + 12], base[16 * i + 14]) ?? STOREY * campus.explode;
          for (const e of [1, 5, 9, 13]) a[o + e] *= rise / STOREY;
        }
        if (shaft && cut.has(f)) a[o + 5] = WALL_H - 0.02; // under the tops of the walls there
        a[o + 13] += campus.y(f) + (propLift.get(f)?.(base[16 * i + 12], base[16 * i + 14]) ?? 0); // building ground + floor
      });
      ims[0].instanceMatrix.needsUpdate = true;
      if (colours) colours.needsUpdate = true;
      for (const im of ims) (im.count = n), (im.visible = n > 0), im.computeBoundingSphere();
    }
  }

  return {
    /** Run f once the interior glb kit loads (lazily, when an interior opens). */
    onKit(f: (k: Record<string, Parts>) => void) {
      if (kitP) void kitP.then(f);
      else kitCbs.push(f);
    },
    /** Each floor's stair props (loaded lazily when a route runs): route/line/climb.ts walks their flights. */
    stairs: () => getProps().then((all) => (floorId: string) => (all[floorId] ?? []).filter((p): p is BoxProp => p.kind === "stair")),
    /** Start loading interior props once (no-op after first call). */
    ensure: () => (loaded ??= loadProps().catch((e) => { loaded = null; console.error("props.json", e); })),
    /** Restack on the next frame. */
    restack: () => void (restack = true),
    /** Before each render: restack if asked, and pick each square's door detail. */
    frame() {
      if (restack) restackProps(), invalidateAO();
      doorDetail();
      for (const im of shades) im.visible = im.count > 0 && roomLight.value > 0; // on the map the sun and the AO shade them
    },
  };
}
