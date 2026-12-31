// Which exterior models show, and when a building's floors are fetched and freed.
import type { cameraModes } from "../../camera/cameraModes";
import type { propMeshes } from "../../interior/propMeshes";
import type { playback } from "../../route/walkthrough/playback";
import type { Stage } from "../../stage";
import { exteriorKind } from "../../ui/settings/models";
import { ui } from "../../ui/store";
import type { campusExteriors } from "../exterior";
import { status } from "../loadSequence";
import type { Built, CampusScene } from "../scene";
import { gone, rising } from "../years/past";
import { cutter } from "../plan/cut";

interface Deps {
  exteriors: ReturnType<typeof campusExteriors>;
  props: ReturnType<typeof propMeshes>;
  cam: ReturnType<typeof cameraModes>;
  /** Made after this: the walker needs showExteriors. */
  walker: () => ReturnType<typeof playback>;
  dev: boolean;
}

/** The status while an opened building's floors are fetched. */
export const OPENING = "Loading building…";

export type ShownBuildings = ReturnType<typeof shownBuildings>;

export function shownBuildings({ renderer, redraw }: Stage, campus: CampusScene, { exteriors, props, cam, walker, dev }: Deps) {
  /** Buildings whose floors are in (Built.fill), and those being fetched. */
  const filled = new Set<string>(), filling = new Set<string>();
  /** The exterior models are in (or failed): from then on a building with none shown fetches its floors. */
  let modelsIn = false;
  /** Work in hand that reads floors with no route on screen (hold). */
  let holds = 0;
  /** Fetch b's floors, then set them as the view is now: layers, walk-view walls, the shown floor's cut-away. */
  function fillFloors(b: Built) {
    const furnished = props.ensure();
    if (filling.has(b.id)) return;
    filling.add(b.id);
    b.fill().then(() => {
      filled.add(b.id);
      const { layers } = ui.get();
      b.group.traverse((o) => (o.name === "wall" && (o.visible = layers.walls), o.name === "shell" && (o.visible = layers.shells)));
      walker().walls();
      if (!ui.get().explore) campus.showFloor(cam.mode === "walk" ? null : ui.get().floor, walker().open());
      showExteriors();
    }, (e) => console.error(b.id, e)) // its model stays; the next change of view tries again
      .finally(async () => {
        filling.delete(b.id);
        await furnished; // stairs, doors and furniture come after the floors, the first time
        if (ui.get().loading === OPENING) status("");
      });
  }

  const cut = cutter(renderer);

  /** Exteriors on in the campus view, by their Settings switch; the selected building's is cut open so its floors show.
   *  renew: the shadow map even when no exterior changed (new floors in, other models toggled). */
  function showExteriors(renew = true) {
    const { models, layers, explore } = ui.get();
    const route = new Set(ui.get().walk ? [...walker().open().keys()].map((b) => b.id) : []); // the way through its other buildings shows too
    // in walk view the one the walker is in and the next across a link, never the selected one: it may stand far ahead
    const open = (code: string) => cam.mode === "walk" ? code === walker().walkIn || code === walker().beside : code === campus.current?.id || route.has(code);
    // an opened building keeps its model until its floors are in, so it never shows empty
    const inside = (code: string) => explore ? explore.indoor?.id === code || explore.beside.includes(code) : open(code);
    // its model stays round the floors: cut open over them on the map, less the storey walked at eye level (explore/indoor/carve.ts); not with the floors spread apart
    const round = campus.explode === 1 && (explore || cam.mode === "walk" ? "round" : layers.shells && "cut");
    if (exteriors.show((code) => models[exteriorKind(code)] && (!gone(code) || rising(code)) && (!(inside(code) && filled.has(code)) ? "whole" : round))) renew = true;
    // a shown exterior is opaque and hides its building's floors: skip drawing them (most of the campus's draw calls).
    // ?dev keeps them, so a floor plan off its model pokes through and shows the misalignment
    for (const b of campus.buildings()) {
      b.group.userData.cut = exteriors.cut(b.id);
      b.group.visible = !gone(b.id) && ((dev && !explore) || !exteriors.visible(b.id));
      // floors are fetched when first shown; while the models load every building looks bare, so only an opened one counts
      if (!filled.has(b.id) && (open(b.id) || (b.group.visible && (modelsIn || dev)))) fillFloors(b);
      // hidden behind its model again: free its floors (a route keeps its buildings', for the walk, and so does hold)
      else if (filled.has(b.id) && !b.group.visible && !open(b.id) && explore?.opening !== b.id && !explore?.ready.includes(b.id) && !inside(b.id) && !ui.get().route && !holds) filled.delete(b.id), b.unload();
    }
    props.restack();
    if (renew) renderer.shadowMap.needsUpdate = true;
    redraw();
  }

  return {
    fillFloors,
    /** Before each render: the cut follows the floors shown. */
    frame: () => cut([...campus.buildings()].filter((b) => b.group.userData.cut), campus.y),
    showExteriors,
    /** Keeps every floor fetched until `work` is done, then frees the hidden ones. */
    async hold<T>(work: () => Promise<T>): Promise<T> {
      holds++;
      try {
        return await work();
      } finally {
        holds--;
        showExteriors(false);
      }
    },
    /** The building's floors are in. */
    filled: (id: string) => filled.has(id),
    get modelsIn() {
      return modelsIn;
    },
    /** The exterior models are in, or failed. */
    modelsDone: () => void (modelsIn = true),
  };
}
