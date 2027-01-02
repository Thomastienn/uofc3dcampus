// The bare land under the map fills: the far skirt to the horizon, the hills (data/terrain.json) and, below high, the plane that
// shows the sun's shadows.
import * as THREE from "three";
import { offPlans } from "../campus/plan/cut";
import { zoneUniforms } from "../campus/modes/zoneShader";
import { cutOut } from "../explore/indoor/carve";
import { patch } from "../life/hooks";
import { LAND as UNDER, type terrain } from "../map/ground/terrain";
import { NO_AO } from "../post";
import { litGround } from "./look";

/** `invalidate`: the cached AO is stale (the hills are in). */
export function bareLand(renderer: THREE.WebGLRenderer, scene: THREE.Scene, invalidate: () => void) {
  // below high the ground fills are unlit, so a transparent plane above them shows the shadows (the terrain mesh, once loaded)
  // no depth write: a transparent overlay that wrote depth hid the lamp pools under it whenever three sorted it first (camera angle)
  const shadowMat = new THREE.ShadowMaterial({ opacity: 0.42, depthWrite: false });
  cutOut(shadowMat);
  offPlans(shadowMat);
  const shadowCatcher = new THREE.Mesh<THREE.BufferGeometry>(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), shadowMat);
  shadowCatcher.position.y = 0.03;
  shadowCatcher.receiveShadow = true;
  shadowCatcher.name = "shadow catcher";
  scene.add(shadowCatcher);
  let hills: THREE.Mesh | undefined;
  /** Lay the shadow catcher on the terrain, 0.03 m up like the flat one. */
  function catchOnTerrain({ pos, index, normal }: ReturnType<ReturnType<typeof terrain>["mesh"]>) {
    const g = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(pos, 3)).setAttribute("normal", new THREE.BufferAttribute(normal, 4, true)).setIndex(new THREE.BufferAttribute(index, 1));
    g.computeBoundingSphere();
    // drop CPU vertex/index copies once uploaded to VRAM (only boundingSphere is read on CPU)
    const release = function (this: THREE.BufferAttribute) { this.array = new Float32Array(0); };
    const posA = g.attributes.position, normA = g.attributes.normal;
    if (posA instanceof THREE.BufferAttribute) posA.onUpload(release);
    if (normA instanceof THREE.BufferAttribute) normA.onUpload(release);
    g.index?.onUpload(function (this: THREE.BufferAttribute) { this.array = new Uint16Array(0); });
    shadowCatcher.geometry.dispose();
    shadowCatcher.geometry = g;
    // the land as a solid surface just under the map fills (lowest at -0.25), so a gap shows the hillside, not what is under it;
    // drawn after fills (renderOrder 5) so Early-Z skips the ~95% covered by campus fills and buildings
    const mesh = (hills = new THREE.Mesh(g, hillsMat));
    mesh.name = "hills"; // life/blades.ts and life/nature/blades/ grow grass on it
    // lit (High), it takes the shade the fills take, or a lawn the map does not draw is sunny in a building's shadow
    mesh.onBeforeRender = () => void (mesh.receiveShadow = hillsMat.defines?.LIT !== undefined);
    mesh.position.y = UNDER;
    mesh.renderOrder = 5;
    mesh.layers.set(NO_AO); // sits under campus fills and casts no shadow: neither AO nor the shadow map needs its 61k tris
    ground.add(mesh);
    invalidate();
  }

  const ground = new THREE.Group();
  scene.add(ground);
  // base land under the per-building ground patches, so gaps between them don't show the sky.
  // Drawn after buildings, fills and hills at far-plane clip depth so Early-Z skips ~99% of its pixels (even where terrain y < 0)
  // while writing depth to occlude the skyDome behind it. Coloured as unmapped ground, not the haze, so a gap does not look like a hole
  const LAND = 0xd9dfcc;
  const farLand = !renderer.capabilities.logarithmicDepthBuffer;
  const landMat = litGround({ color: LAND, depthWrite: farLand }), hillsMat = litGround({ color: LAND });
  hillsMat.defines!.UNMAPPED = ""; // the aerial says what it is made of (life/nature/ground/shown.ts)
  if (farLand) {
    patch(landMat, "landFar", (s) => {
      s.vertexShader = s.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
        #ifdef USE_REVERSED_DEPTH_BUFFER
          gl_Position.z = 1e-6 * gl_Position.w;
        #else
          gl_Position.z = 0.999999 * gl_Position.w;
        #endif`);
    });
  }
  const land = new THREE.Mesh(new THREE.PlaneGeometry(4e4, 4e4).rotateX(-Math.PI / 2), landMat);
  land.receiveShadow = false; // outer horizon skirt beyond campus shadows
  land.renderOrder = farLand ? 10 : -1;
  land.layers.set(NO_AO); // outer horizon skirt beyond AO's clip box
  ground.add(land);

  /** Before each frame, `flat`: a flat map (camera/flat.ts) shows the far land where the hills would, in the same colour, but for the map mode that colours them by height. */
  const flatten = (flat: boolean) => void (hills && (hills.visible = !flat || zoneUniforms.cfZone.value === 2));

  return { ground, land, hillsMat, shadowCatcher, catchOnTerrain, flatten };
}
