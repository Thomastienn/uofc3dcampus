// Sun shadow maps. The two large ones are drawn only when the sun or what it lights changes; a small sharp one follows the camera near the ground.
import * as THREE from "three";

export function makeShadows(renderer, U, sun, casters) {
  const sides = { A: [8192, 8192], B: [8192, 8192], C: [4096, 4096] };
  const look = new THREE.Matrix4(), toSun = new THREE.Matrix4(), maps = {};
  /** Turns the maps to the sun (a direction); draw() each one after it. */
  function aim(sun) {
    toSun.copy(look.lookAt(sun, new THREE.Vector3(), new THREE.Vector3(0, 0, 1))).invert();
    for (const { cam } of Object.values(maps)) cam.matrix.copy(look), cam.matrixWorld.copy(look), cam.matrixWorldInverse.copy(toSun);
  }
  for (const [k, [w, h]] of Object.entries(sides)) {
    const depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedShortType); // steps of 2 to 25 cm, a sixth of what sunShadow lifts a point by, or less
    depthTexture.compareFunction = THREE.GreaterEqualCompare; // reversed depth: nearer the sun is larger
    depthTexture.magFilter = depthTexture.minFilter = THREE.LinearFilter;
    const rt = new THREE.WebGLRenderTarget(w, h, { depthTexture, format: THREE.RedFormat, type: THREE.UnsignedByteType });
    renderer.properties.get(rt).__webglFramebuffer = renderer.getContext().createFramebuffer(); // three adds the depth to it, but not the colour picture (64 MB at 8192²) it would make with one of its own
    const cam = new THREE.OrthographicCamera();
    cam._reversedDepth = true;
    cam.matrixAutoUpdate = false;
    maps[k] = { rt, cam, w, h };
    U[`tSh${k}`] = { value: depthTexture };
    U[`uSh${k}`] = { value: new THREE.Matrix4().makeScale(0, 0, 0).setPosition(9, 9, 9) }; // outside: unused until drawn
  }
  aim(sun);
  U.uShR = { value: new THREE.Vector3(1, 1, 1) };
  const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 1, 0, 0, 0, 0, 1); // clip z is 0..1 already

  const box = new THREE.Box3(), p = new THREE.Vector3();
  /** Draws map k so that it covers the world box lo..hi; reach = extra metres toward the sun for casters outside it. */
  function draw(k, lo, hi, reach = 0, list = casters) {
    const m = maps[k], c = m.cam;
    box.makeEmpty();
    for (let i = 0; i < 8; i++) box.expandByPoint(p.set(i & 1 ? hi.x : lo.x, i & 2 ? hi.y : lo.y, i & 4 ? hi.z : lo.z).applyMatrix4(toSun));
    const rx = (box.max.x - box.min.x) / m.w, ry = (box.max.y - box.min.y) / m.h;
    const x = Math.floor(box.min.x / rx) * rx, y = Math.floor(box.min.y / ry) * ry; // whole texels, so a moving map does not crawl
    Object.assign(c, { left: x, right: x + rx * m.w, bottom: y, top: y + ry * m.h, near: -box.max.z - reach, far: -box.min.z });
    c.updateProjectionMatrix();
    renderer.setRenderTarget(m.rt);
    renderer.clear();
    for (const s of list) renderer.render(s, c);
    U[`uSh${k}`].value.multiplyMatrices(bias, c.projectionMatrix).multiply(toSun);
    U.uShR.value[{ A: "x", B: "y", C: "z" }[k]] = Math.max(rx, ry);
  }
  return { aim, draw, maps };
}
