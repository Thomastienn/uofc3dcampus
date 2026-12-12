// Run in the page (window.mjs or shot.mjs): frame times while the camera moves, and the last moving frame beside the same view at rest.
(async () => {
  const tick = () => new Promise(requestAnimationFrame), c = city.camera.position, out = { pics: {} }, { peak } = city.result;
  let want = null;
  const run = city.post.run;
  city.post.run = (...a) => {
    run(...a);
    if (want) want = want(city.renderer.domElement.toDataURL("image/png")); // only readable right after drawing
  };
  const grab = () => new Promise((done) => (want = (url) => void done(url)));
  for (const [name, cam, speed, turn] of [["walk", "plaza", 4, 0], ["turn", "street", 0, 0.5], ["fly", "drone", 60, 0.1], ["high", "hero", 200, 0]]) {
    city.controls.go(cam);
    for (let i = 0; i < 200; i++) await tick();
    const start = c.clone(), d = city.camera.getWorldDirection(new city.THREE.Vector3()), up = new city.THREE.Vector3(0, 0, 1), dts = [];
    const q0 = city.camera.quaternion.clone(), q = new city.THREE.Quaternion();
    d.z = 0;
    for (const k in peak) delete peak[k];
    let t0 = await tick(), last = t0, t = 0;
    while (t < 4) {
      const now = await tick();
      dts.push(now - last);
      last = now;
      t = (now - t0) / 1000;
      c.copy(start).addScaledVector(d, speed * t);
      city.camera.quaternion.copy(q.setFromAxisAngle(up, turn * t)).multiply(q0);
    }
    const peaks = Object.fromEntries(Object.entries(peak).map(([k, v]) => [k, +v.toFixed(1)])); // before the picture, which is slow itself
    out.pics[`${name}_moving`] = await grab();
    for (let i = 0; i < 150; i++) await tick();
    out.pics[`${name}_rest`] = await grab();
    dts.sort((a, b) => a - b);
    const at = (p) => +dts[Math.floor((dts.length - 1) * p)].toFixed(1);
    out[name] = { fps: Math.round(dts.length / t), ms50: at(0.5), ms95: at(0.95), ms99: at(0.99), worst: dts.slice(-5).map((v) => +v.toFixed(1)), gpuPeak: peaks };
  }
  city.post.run = run;
  return Object.assign(out, { size: city.result.size, gpuMB: Math.round(city.result.gpuMB), downloadMB: Math.round(city.result.downloadMB) });
})()
