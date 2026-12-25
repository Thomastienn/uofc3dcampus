// ?dev: the navigation graph (scripts/build_graph.py) drawn over the plans, with node, edge and cut-off counts.
import * as THREE from "three";
import type { NavGraph, NavNode } from "../../../schema/floorplan";
import type { Built, CampusScene } from "../campus/scene";
import { merge } from "../route/nav";
import type { Stage } from "../stage";
import { ui } from "../ui/store";

const NAV_Y = 0.3; // above the plan overlay (0.12), below room walls
const navColor: Record<string, number> = {
  corridor: 0x2563eb, door: 0x16a34a, space: 0x6b7280, stair: 0xea580c, elevator: 0x9333ea,
  exit: 0xdb2777, outdoor: 0x0d9488, building_link: 0xca8a04,
};
const navMats = {
  pt: new THREE.PointsMaterial({ size: 5, sizeAttenuation: false, vertexColors: true }),
  line: new THREE.LineBasicMaterial({ vertexColors: true }),
};
const NAV_CUT = 0xdc2626;
const css = (hex: number) => "#" + hex.toString(16).padStart(6, "0");
const empty: NavGraph = { nodes: [], edges: [] };

function navObject(kind: "pt" | "line", pos: number[], col: number[]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  return Object.assign(kind === "pt" ? new THREE.Points(g, navMats.pt) : new THREE.LineSegments(g, navMats.line), { name: "nav" });
}

/** Node ids in the largest connected piece of the graph. */
function mainComponent(g: NavGraph) {
  const adj = new Map<string, string[]>();
  for (const e of g.edges) {
    adj.set(e.from, [...(adj.get(e.from) ?? []), e.to]);
    adj.set(e.to, [...(adj.get(e.to) ?? []), e.from]);
  }
  const seen = new Set<string>();
  let best = new Set<string>();
  for (const n of g.nodes) {
    if (seen.has(n.id)) continue;
    const comp = new Set([n.id]);
    for (const v of comp) for (const w of adj.get(v) ?? []) if (!seen.has(w)) seen.add(w), comp.add(w);
    seen.add(n.id);
    if (comp.size > best.size) best = comp;
  }
  return best;
}

/** `navGraph(id)`: a building's or the campus graph, fetched once. */
export function devGraph({ scene, redraw }: Stage, campus: CampusScene, navGraph: (id: string) => Promise<NavGraph>) {
  ui.set({
    navKey: [...([["corridor", "Corridor"], ["door", "Door"], ["space", "Room"], ["stair", "Stair"], ["elevator", "Elevator"],
      ["exit", "Exit"], ["outdoor", "Outdoor"], ["building_link", "Bridge/tunnel"]] as const)
      .map(([k, label]) => ({ label, color: css(navColor[k]) })), { label: "Cut off", color: css(NAV_CUT) }],
  });

  /** Per building, per floor: node, edge and cut-off counts. A stair/elevator link counts on its lower floor. */
  const navStats = new Map<string, Map<string, { nodes: number; edges: number; cut: number }>>();

  function navCount(floorId?: string) {
    const { current } = campus;
    const floors = current ? [...(navStats.get(current.id)?.values() ?? [])] : [...navStats.values()].flatMap((m) => [...m.values()]);
    const one = floorId && current ? navStats.get(current.id)?.get(floorId) : undefined;
    const pick = floorId ? (one ? [one] : []) : floors;
    const sum = (k: "nodes" | "edges" | "cut") => pick.reduce((a, f) => a + f[k], 0).toLocaleString();
    const where = current ? `${current.id}${floorId ? ` floor ${current.floors.find((f) => f.id === floorId)?.level}` : ""}` : `Campus (${navStats.size} buildings)`;
    ui.set({ navCount: `${where}: ${sum("nodes")} nodes · ${sum("edges")} edges · ${sum("cut")} cut off` });
  }

  /** Stair/elevator links, drawn in the building group: their y follows the floor spacing via scale.y. */
  const navLinks: THREE.Object3D[] = [];

  /** Nodes coloured by kind (red: cut off from the building's main graph), edges per floor, links between floors. */
  function drawGraph(b: Built, g: NavGraph) {
    const floors = new Map(b.floors.map((f) => [f.id, f]));
    const byId = new Map(g.nodes.map((n) => [n.id, n]));
    const linked = mainComponent(g);
    const stats = new Map<string, { nodes: number; edges: number; cut: number }>();
    const stat = (id: string) => stats.get(id) ?? stats.set(id, { nodes: 0, edges: 0, cut: 0 }).get(id)!;
    for (const n of g.nodes) (stat(n.floorId).nodes++, linked.has(n.id) || stat(n.floorId).cut++);
    for (const e of g.edges) {
      const a = byId.get(e.from)!, z = byId.get(e.to)!;
      stat((floors.get(a.floorId)?.y ?? 0) <= (floors.get(z.floorId)?.y ?? 0) ? a.floorId : z.floorId).edges++;
    }
    navStats.set(b.id, stats);
    navCount(campus.current ? ui.get().floor ?? undefined : undefined);
    const c = new THREE.Color();
    const rgb = (hex: number) => c.setHex(hex).toArray();
    const per = new Map<string, { pts: number[]; pc: number[]; seg: number[]; sc: number[] }>();
    const at = (id: string) => per.get(id) ?? per.set(id, { pts: [], pc: [], seg: [], sc: [] }).get(id)!;
    for (const n of g.nodes) {
      const f = at(n.floorId);
      f.pts.push(n.point[0], NAV_Y, n.point[1]);
      f.pc.push(...rgb(linked.has(n.id) ? navColor[n.kind] ?? 0 : NAV_CUT));
    }
    const vSeg: number[] = [], vCol: number[] = [];
    for (const e of g.edges) {
      const a = byId.get(e.from)!, z = byId.get(e.to)!;
      const col = rgb(navColor[e.kind] ?? navColor.corridor);
      if (a.floorId === z.floorId) {
        at(a.floorId).seg.push(a.point[0], NAV_Y, a.point[1], z.point[0], NAV_Y, z.point[1]);
        at(a.floorId).sc.push(...col, ...col);
        continue;
      }
      const ya = floors.get(a.floorId)?.y ?? 0, yz = floors.get(z.floorId)?.y ?? 0;
      vSeg.push(a.point[0], ya + NAV_Y, a.point[1], z.point[0], yz + NAV_Y, z.point[1]);
      vCol.push(...col, ...col);
    }
    for (const [id, d] of per) {
      const f = floors.get(id);
      if (!f) continue;
      f.group.add(navObject("pt", d.pts, d.pc));
      if (d.seg.length) f.group.add(navObject("line", d.seg, d.sc));
    }
    if (vSeg.length) {
      const v = navObject("line", vSeg, vCol);
      v.scale.y = campus.explode;
      navLinks.push(v);
      b.group.add(v);
    }
    redraw();
  }

  /** Campus graph lines at the current floor spacing; set by drawCampus. */
  let restackCampus: (() => void) | null = null;

  /** Campus graph: walkways, exit -> walkway edges and bridges/tunnels, in the scene (they span buildings). */
  async function drawCampus(c: NavGraph) {
    const all = merge([...(await Promise.all([...campus.ids()].map((id) => navGraph(id).catch(() => empty)))), c]);
    const byId = new Map(all.nodes.map((n) => [n.id, n]));
    const ends: [NavNode, NavNode][] = [], col: number[] = [], rgb = new THREE.Color();
    for (const e of c.edges) {
      const a = byId.get(e.from), z = byId.get(e.to);
      if (!a || !z) continue;
      const at = [a.kind, z.kind];
      rgb.setHex(navColor[e.kind !== "walk" ? e.kind : at.includes("connector") ? "building_link" : at.includes("exit") ? "exit" : "outdoor"]);
      ends.push([a, z]);
      col.push(...rgb.toArray(), ...rgb.toArray());
    }
    const pos = () => ends.flatMap(([a, z]) => [a.point[0], campus.nodeY(a) + NAV_Y, a.point[1], z.point[0], campus.nodeY(z) + NAV_Y, z.point[1]]);
    const v = navObject("line", pos(), col);
    restackCampus = () => v.geometry.setAttribute("position", new THREE.Float32BufferAttribute(pos(), 3));
    scene.add(v);
    redraw();
  }

  return {
    draw: drawGraph,
    drawCampus,
    count: navCount,
    /** Follow the floor spacing. */
    restack() {
      for (const v of navLinks) v.scale.y = campus.explode;
      restackCampus?.();
    },
  };
}
