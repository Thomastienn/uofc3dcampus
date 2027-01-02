// Tags over the 3D view (CSS2D labels): buildings, rooms, map and campus places, amenities and the search pin. They show by camera distance,
// and a click on one is looked up here (MapControls takes the pointer, so tags get no clicks of their own).
import * as THREE from "three";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import type { CampusIndex, NavGraph } from "../../../schema/floorplan";
import type { LayoutEntry } from "./building";
import type { Room } from "./floors";
import { amenities, ICONS, isShaft, type Amenity } from "./plan/key.ts";
import type { Built, BuiltFloor, CampusScene } from "./scene";
import type { underTap } from "./selection/underTap";
import type { Stage } from "../stage";
import { pointRef, waterRef, type Amenities } from "../map/places/amenities.ts";
import { closedAreas, closedRef } from "../map/places/closedAreas.ts";
import { groundAt } from "../dev/groundAt.ts";
import type { Marks } from "../map/ground/osmGround.ts";
import { whatWhere } from "../map/places/places.ts";
import { lotRef, stationRef, stopRef, type ModelPlace } from "../map/places/poi.ts";
import type { PoiRef } from "../ui/store";
import { came, gone, undated } from "./years/past.ts";
import { fresh, later } from "./years/play.ts";
import { bookableTints } from "../booking/tints.ts";

/** Building tags show the code from afar and add the full name within NAME_NEAR m of the camera. */
const NAME_NEAR = 400;
export const ROOM_NEAR = 150; // m from the camera: a building framed by select() is about this far
/** Campus places show from a little farther than rooms; residences, being whole buildings, from farther still. */
const PLACE_NEAR = 250, RESIDENCE_NEAR = 700;
/** Small things many of which are alike (picnic tables, pay stations only OpenStreetMap has): as rooms. */
const SMALL: PoiRef["kind"][] = ["emergency", "outdoor"];
/** Tag height (m) over the ground where a model would cover it. */
const HIGH: Partial<Record<PoiRef["kind"], number>> = { residence: 12, art: 9, sport: 9 };
/** Benches are many (352): only close up. Search's Show all on map pins them from any distance. */
const BENCH_NEAR = 36;
/** A closed area is seen from as far as its hatching is told from the ground. */
const CLOSED_NEAR = 900;
const SIGNS: Record<Amenity, string> = { stair: "Stairs", elevator: "Elevator", washroom: "Washroom", exit: "Exit" };

export type Tags = ReturnType<typeof campusTags>;

/** `tints`: bookable rooms tinted on the shown floor (booking/tints.ts); a click on one counts as on its tag.
 *  `under`: what is drawn where a click misses every tag (underTap.ts). */
export function campusTags(st: Stage, campus: CampusScene, under: ReturnType<typeof underTap> = () => ({ id: null }), tints = bookableTints(st, campus)) {
  const { camera } = st;
  /** Bus stop, station and car park tags (bake.ts marks); `near` is the camera distance (m) below which a tag shows. */
  const pois = new THREE.Group();
  /** Place tag element -> its place, for the click handler (like roomOf). */
  const poiOf = new WeakMap<Element, PoiRef>();
  /** Exterior model code -> the place made from it. */
  const placeOf = new Map<string, PoiRef>();
  st.scene.add(pois);
  const closed = closedAreas(st);
  const buildingTags: CSS2DObject[] = [];
  /** Room tag element -> its room, for the click handler. */
  const roomOf = new WeakMap<Element, [Built, BuiltFloor, Room]>();
  /** Room or place -> its own tag, so a pick marks that tag instead of pinning (places by kind and spot: search makes its own refs). */
  const tagOf = new WeakMap<Room, HTMLElement>();
  const placeTag = new Map<string, HTMLElement>();
  const placeKey = (p: PoiRef) => `${p.kind} ${p.x} ${p.z} ${p.name}`; // two desks can share a spot
  const pinTag = document.createElement("div");
  pinTag.className = "tag pin";
  const pin = new CSS2DObject(pinTag);
  /** The room or place tag marked as picked; it shows at any distance. */
  let picked: HTMLElement | null = null;
  /** Indoor water points and places, for floors whose rooms are tagged after they arrive. */
  const indoor: { p: PoiRef; cls: string; near: number }[] = [];
  let counted: CSS2DObject[] = [];

  const at = new THREE.Vector3();
  let zoomDirty = false;
  const zoom = () => {
    zoomDirty = false;
    const open = campus.current?.floors.some((f) => f.tags?.visible) ? campus.current.id : null;
    for (const o of pois.children) {
      const { element: el } = o as CSS2DObject, { floorId, code, near } = o.userData, f = floorId && campus.floor(floorId);
      if (f) o.position.y = campus.y(f) + 0.6;
      const nearby = camera.position.distanceTo(o.position) < near; // first, as few are: this runs for every tag as the camera moves
      o.visible = (el === picked || (nearby && !(campus.current && el.classList.contains("bench")) && !(open && floorId && code === open)))
        && !gone(code) // first completed after the year shown
        && (!el.classList.contains("closed") || closed.shown());
    }
    for (const o of buildingTags) {
      o.visible = !gone(o.userData.code) || later(o.userData.code);
      const named = camera.position.distanceTo(o.position) < NAME_NEAR; // in the scene itself: its position is the world's
      if (named !== o.userData.named) o.element.classList.toggle("named", (o.userData.named = named));
    }
    // room tags sit in floor groups: their world y is the building's plus the floor's (at the current floor spacing)
    for (const f of campus.current?.floors ?? []) for (const o of f.tags?.children ?? [])
      o.visible = (o as CSS2DObject).element === picked || camera.position.distanceTo(at.set(o.position.x, campus.y(f), o.position.z)) < o.userData.near;
  };
  /** The tags for the year shown (campus/years/past.ts): those not there yet stand on their footprint with the year they came, those with no known year are marked, the new ones stand out; no source dates a residence. */
  const year = () => {
    for (const { element: el, position: at, userData: { code, top } } of buildingTags) {
      el.classList.toggle("undated", undated(code)), el.classList.toggle("fresh", fresh(code)), el.classList.toggle("later", later(code));
      at.y = later(code) ? st.y(at.x, at.z) : top;
      el.dataset.year = String(came(code) ?? "");
    }
    for (const o of pois.children) if ((o as CSS2DObject).element.classList.contains("residence")) (o as CSS2DObject).element.classList.toggle("undated", undated("residence"));
    zoom();
  };
  // Defer zoom() out of controls change into prerender (frame()) so multi-touch pointermoves do not toggle DOM classes between OrbitControls' clientHeight reads
  st.controls.addEventListener("change", () => void (zoomDirty = true));

  /** A place's tag, registered for clicks and for the pick mark. */
  function make(p: PoiRef, cls: string, text: string, routes?: string | null, own = true) {
    const el = document.createElement("div");
    el.className = `tag poi ${cls}`;
    el.title = routes ? `Routes ${routes}` : text; // long names are cut off in the tag
    el.append(Object.assign(document.createElement("span"), { textContent: text }));
    if (routes) el.append(Object.assign(document.createElement("small"), { textContent: routes }));
    poiOf.set(el, p);
    if (own) placeTag.set(placeKey(p), el);
    return new CSS2DObject(el);
  }

  /** A map place's tag, y m over the ground; it shows within `near` m of the camera. */
  function poi(p: PoiRef, cls: string, text: string, x: number, y: number, z: number, near: number, routes?: string | null) {
    const o = make(p, cls, text, routes);
    o.position.set(x, st.y(x, z) + y, z);
    Object.assign(o.userData, { near, code: (p.within ?? "").split("/")[0] });
    pois.add(o);
    return o;
  }

  /** A locker bank's name is its building and floor, a printer's its room, which the map shows already and a tag would cut off. */
  const indoorText = (p: PoiRef) => whatWhere(p)?.[0] ?? p.name;

  /** An indoor place's tag while its floor is not the open one, so a closed building still says what is in it. Not in
   *  placeTag: a pick opens the floor and marks floorTag's. */
  function closedTag(p: PoiRef, cls: string, near: number) {
    const o = make(p, cls, indoorText(p), null, false);
    o.position.set(p.x, st.y(p.x, p.z), p.z); // zoom() lifts it to its floor once the building is loaded
    Object.assign(o.userData, { near, floorId: p.floorId, code: p.floorId!.split("/")[0] });
    pois.add(o);
  }

  /** An indoor place's tag with its floor's room tags; a click picks it like search does. */
  function floorTag(f: BuiltFloor, { p, cls, near }: (typeof indoor)[number]) {
    const o = make(p, cls, indoorText(p));
    o.position.set(p.x, 0.6, p.z);
    o.userData.near = near;
    f.tags!.add(o);
  }

  /** Tag an indoor place now if its floor has room tags, else when rooms() makes them. */
  function addIndoor(t: (typeof indoor)[number]) {
    indoor.push(t);
    const f = campus.floor(t.p.floorId!);
    if (f?.tags) floorTag(f, t);
  }

  return {
    /** Show the tags near enough the camera; call after the camera or the floors move. */
    zoom,
    year,
    /** Flush a deferred camera-move zoom pass once before rendering labels. */
    frame: () => void (zoomDirty && zoom()),
    /** A building's tag at world height `top` over its centre. */
    building(b: CampusIndex["buildings"][number], entry: LayoutEntry, top: number) {
      const tag = document.createElement("div");
      tag.className = "tag" + (entry.status === "placed" ? "" : " off");
      tag.dataset.id = b.id;
      tag.append(b.id);
      if (b.names[0] && b.names[0] !== b.id) tag.append(Object.assign(document.createElement("span"), { className: "name", textContent: b.names[0] }));
      tag.title = `${b.names.join(" / ")}${entry.status === "placed" ? "" : ` (${entry.status.replace("_", " ")}: position not on main campus map)`}`;
      const label = new CSS2DObject(tag);
      label.position.set(entry.center[0], top, entry.center[1]);
      Object.assign(label.userData, { code: b.id, top });
      buildingTags.push(label);
      st.scene.add(label);
    },
    /** Where a building's tag stands, for what is put beside it (notes/marks.ts). */
    over: (id: string) => buildingTags.find((o) => o.userData.code === id)?.position,
    /** The map's bus stop, car park and train station tags. */
    marks({ stops, stations, lots }: Pick<Marks, "stops" | "stations" | "lots">) {
      for (const s of stops) poi(stopRef(s), "stop", s.name, s.x, 3.5, s.z, 320, s.routes);
      for (const l of lots) poi(lotRef(l), "lot", l.name, l.x, 1, l.z, 420);
      for (const s of stations) poi(stationRef(s), "station", s.name, s.x, 6, s.z, Infinity);
      zoom();
      st.redraw();
    },
    /** Water point tags (indoor ones on their floor), bench and bike rack tags and the closed areas. */
    amenities(a: Amenities) {
      closed.set(a.closed ?? []);
      for (const c of (a.closed ?? []).map(closedRef)) poi(c, "closed", "Closed area", c.x, 3, c.z, CLOSED_NEAR);
      for (const w of a.water) {
        if (!w.floorId) poi(waterRef(w), "water", w.name, w.x, 1, w.z, ROOM_NEAR);
        else addIndoor({ p: waterRef(w), cls: "water", near: ROOM_NEAR });
      }
      for (const q of a.points ?? []) {
        if (q.kind === "door") continue; // a tag would lie over the modelled door; search lists and pins them
        const p = pointRef(q);
        poi(p, `place ${p.kind}`, p.name, p.x, 2, p.z, p.kind === "bench" ? BENCH_NEAR : ROOM_NEAR);
      }
      zoom();
    },
    /** The street counts of the layer (findings/countLayer.ts), each with its number; none takes them off. */
    counts(list: [PoiRef, string][]) {
      for (const o of counted) pois.remove(o);
      counted = list.map(([p, text]) => poi(p, "place count", text, p.x, 3, p.z, Infinity));
      zoom();
      st.redraw();
    },
    /** Campus place, residence, art and sports tags: on their floor when it is known, else over the ground at their spot. */
    places(places: ModelPlace[]) {
      for (const p of places) {
        if (p.model) placeOf.set(p.model, p);
        const near = p.kind === "residence" ? RESIDENCE_NEAR : SMALL.includes(p.kind) ? ROOM_NEAR : PLACE_NEAR;
        if (p.floorId) {
          addIndoor({ p, cls: `place indoor ${p.kind}`, near });
          if (p.kind !== "study") closedTag(p, `place indoor ${p.kind}`, near); // seating is for someone already inside
        } else poi(p, `place ${p.kind}`, p.name, p.x, HIGH[p.kind] ?? 3, p.z, near);
      }
      year(); // a ?year= link may be up before the residences
      st.redraw();
    },
    /** Room number tags of a building's floors, made once. */
    rooms(b: Built) {
      for (const f of b.floors) {
        if (f.tags) continue;
        f.tags = new THREE.Group();
        for (const r of f.rooms) {
          const el = document.createElement("div");
          el.className = r[4] ? "tag room washroom" : isShaft(r[0]) ? "tag room shaft" : "tag room";
          el.textContent = r[0];
          roomOf.set(el, [b, f, r]);
          tagOf.set(r, el);
          const o = new CSS2DObject(el);
          o.position.set(r[1], 0.6, r[2]); // over the plan overlay (0.12) and nav graph (0.3)
          o.userData.near = ROOM_NEAR;
          f.tags.add(o);
        }
        for (const [text, x, z] of f.prints ?? []) { // a number with no room behind it: read, not picked
          const o = new CSS2DObject(Object.assign(document.createElement("div"), { className: isShaft(text) ? "tag room shaft" : "tag room print", textContent: text }));
          o.position.set(x, 0.6, z);
          o.userData.near = ROOM_NEAR;
          f.tags.add(o);
        }
        for (const t of indoor) if (t.p.floorId === f.id) floorTag(f, t);
        f.group.add(f.tags);
      }
    },
    /** Turns the number tags of floor f's stairs, elevators and washrooms into their signs, and adds one at each way out and at a stair or elevator with no number. Once per set of tags. */
    signs(f: BuiltFloor, graph: NavGraph) {
      if (!f.tags || f.tags.userData.signs) return;
      f.tags.userData.signs = true;
      const byNode = new Map(f.rooms.map((r) => [r[3], r]));
      for (const [n, kind] of amenities(f, graph)) {
        const r = byNode.get(n.id);
        if (n.floorId !== f.id || (kind === "washroom" && !r)) continue;
        const el = (r && tagOf.get(r)) ?? document.createElement("div"), [color, glyph] = ICONS[kind];
        el.classList.remove("shaft"); // an elevator numbered as one
        el.classList.add("tag", "room", "sign", kind);
        el.title = `${SIGNS[kind]} ${r?.[0] ?? ""}`.trim();
        el.role = "img";
        el.ariaLabel = el.title;
        el.style.setProperty("--poi", color);
        el.style.setProperty("--icon", `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'><path d='${glyph}'/></svg>`)}")`);
        if (r) continue;
        const o = new CSS2DObject(el);
        o.position.set(n.point[0], 0.6, n.point[1]);
        o.userData.near = ROOM_NEAR;
        f.tags.add(o);
      }
      zoom();
      st.redraw();
    },
    /** Drop a building's room tags and their elements, so closed buildings keep none in the DOM; rooms() makes them again. */
    dropRooms(b: Built) {
      for (const f of b.floors) {
        f.tags?.traverse((o) => (o as CSS2DObject).element?.remove());
        f.tags?.removeFromParent();
        f.tags = undefined;
      }
    },
    /** What is under a click: a room, a place, or a building id (null: the empty map). `tag`: by its tag, as a bookable room's tint counts too; else by what is drawn there. */
    hit(e: MouseEvent) {
      const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>(".tag");
      const room = hit ? roomOf.get(hit) : tints.hit(e);
      if (!hit && !room) {
        const { model, ...drawn } = under(e), poi = (model && placeOf.get(model)) || (!drawn.id && !drawn.room && closed.at(groundAt(e, st.renderer.domElement, camera, st.y))) || null;
        return { tag: false, poi, ...drawn, id: poi ? null : drawn.id }; // the place tapped, not the building beside it
      }
      const poi = hit && poiOf.get(hit), id = hit?.dataset.id ?? null;
      return { tag: !!(room || poi || id), room, poi, id };
    },
    /** Mark the tag of `of` as picked; a room or place with no tag of its own gets `text` pinned at x, y, z in `parent`. */
    pin(of: Room | PoiRef, text: string, parent: THREE.Object3D, x: number, y: number, z: number) {
      picked = Array.isArray(of) ? tagOf.get(of) ?? null : placeTag.get(placeKey(of)) ?? null;
      if (picked) {
        picked.classList.add("picked");
        return zoom();
      }
      pinTag.textContent = text;
      pin.position.set(x, y, z);
      parent.add(pin);
    },
    unpin() {
      picked?.classList.remove("picked");
      picked = null;
      pin.removeFromParent();
      zoom();
    },
  };
}
