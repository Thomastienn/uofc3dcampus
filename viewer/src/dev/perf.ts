// ?dev: a performance panel over the map. Frame rate, CPU and GPU time per frame, draw calls, triangles, GPU object
// counts, JS heap and a frame time graph. The map renders on demand, so a still camera shows ~0 rendered fps:
// "Continuous" asks for a frame every frame to measure the steady cost. Plain DOM, like devLog.ts.
import type * as THREE from "three";

/** Mean, 95th percentile and max of ms; zeros when empty. */
export function summary(ms: number[]) {
  if (!ms.length) return { mean: 0, p95: 0, max: 0 };
  const s = [...ms].sort((a, b) => a - b);
  return { mean: s.reduce((a, b) => a + b, 0) / s.length, p95: s[Math.min(s.length - 1, Math.floor(s.length * 0.95))], max: s[s.length - 1] };
}

/** One animation loop frame: CPU ms of the whole loop callback, GPU ms once its timer query resolves, and if it rendered the scene. */
type Frame = { at: number; cpu: number; gpu?: number; drew: boolean };

/** GPU time of the GL work between begin() and end(), via EXT_disjoint_timer_query_webgl2; null where the browser hides it
 *  (Firefox, Safari, some Chrome builds). Results come a few frames late. */
function gpuTimer(gl: WebGL2RenderingContext) {
  const ext = gl.getExtension("EXT_disjoint_timer_query_webgl2");
  if (!ext) return null;
  const pending: [WebGLQuery, Frame][] = [];
  let open: WebGLQuery | null = null;
  return {
    begin() {
      this.poll(); // every frame, so results do not pile up between panel refreshes
      open = gl.createQuery();
      gl.beginQuery(ext.TIME_ELAPSED_EXT, open);
    },
    end(f: Frame) {
      gl.endQuery(ext.TIME_ELAPSED_EXT);
      pending.push([open!, f]);
      while (pending.length > 60) gl.deleteQuery(pending.shift()![0]); // context lost or a stalled GPU: do not pile up
    },
    poll() {
      const disjoint = gl.getParameter(ext.GPU_DISJOINT_EXT); // clocks reset: in-flight results are garbage
      while (pending.length && gl.getQueryParameter(pending[0][0], gl.QUERY_RESULT_AVAILABLE)) {
        const [q, f] = pending.shift()!;
        if (!disjoint) f.gpu = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
        gl.deleteQuery(q);
      }
    },
  };
}

const KEEP = 600; // frames kept: 2 s at 300 Hz; the graph shows the last W
const W = 180, H = 56, SCALE = 50; // graph px, ms at the top

/** The panel; begin() and end() wrap each animation loop callback (stage.ts run()). */
export function perfHud(renderer: THREE.WebGLRenderer, redraw: () => void, level: () => string) {
  const gl = renderer.getContext() as WebGL2RenderingContext, gpu = gpuTimer(gl);
  const ext = gl.getExtension("WEBGL_debug_renderer_info"), card = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  const { info } = renderer;
  info.autoReset = false; // count every pass of a frame (post.ts renders several), reset in begin()
  const frames: Frame[] = [];
  let t0 = 0, continuous = false, open = true;
  let last = { calls: 0, tris: 0, points: 0, lines: 0 };

  const box = document.createElement("div");
  box.className = "devlog"; // ?shot hides it (style.css)
  box.style.cssText =
    "position:fixed;right:8px;bottom:9rem;z-index:9999;background:rgba(0,0,0,.8);color:#ddd;padding:6px 8px;border-radius:6px;" +
    "font:11px/1.35 ui-monospace,monospace;user-select:none";
  const head = document.createElement("div");
  head.style.cssText = "display:flex;gap:8px;align-items:center;cursor:pointer";
  head.title = "Click to fold";
  const fps = document.createElement("b");
  const btn = document.createElement("button");
  btn.style.cssText = "font:inherit;padding:0 6px;border-radius:4px;border:1px solid #666;background:#222;color:#ddd;cursor:pointer";
  const body = document.createElement("div");
  const canvas = document.createElement("canvas");
  canvas.width = W * devicePixelRatio;
  canvas.height = H * devicePixelRatio;
  canvas.style.cssText = `width:${W}px;height:${H}px;display:block;margin:4px 0`;
  canvas.title = "Per loop frame, max of CPU (blue) and GPU (orange); faint: frames that drew nothing new. Lines: 60 and 30 fps.";
  const text = document.createElement("pre");
  text.style.cssText = "margin:0;font:inherit";
  head.append(fps, btn);
  body.append(canvas, text);
  box.append(head, body);
  document.body.append(box);

  const setBtn = () => (btn.textContent = continuous ? "■ continuous" : "▶ continuous");
  setBtn();
  btn.title = "Render every frame, so frame times measure the steady cost (the map normally renders only on a change)";
  btn.onclick = (e) => (e.stopPropagation(), (continuous = !continuous), setBtn());
  head.onclick = () => ((open = !open), (body.style.display = open ? "" : "none"));

  // its own rAF: asks for continuous frames (it runs after the render loop's, so the next frame renders) and refreshes the panel
  let shown = 0;
  const tick = (now: number) => {
    requestAnimationFrame(tick);
    if (continuous) redraw();
    if (now - shown < 500) return;
    shown = now;
    show(now);
  };
  requestAnimationFrame(tick);

  function show(now: number) {
    // over 2 s, so a slow GPU (a frame a second) still shows a rate
    const recent = frames.filter((f) => now - f.at < 2000), drawn = recent.filter((f) => f.drew);
    const rate = (n: number) => (n / 2).toFixed(n < 20 ? 1 : 0);
    fps.textContent = `${rate(drawn.length)} fps`;
    if (!open) return;
    const cpu = summary(drawn.map((f) => f.cpu)), gms = drawn.flatMap((f) => (f.gpu === undefined ? [] : [f.gpu]));
    const g = summary(gms), mem = (performance as { memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number } }).memory;
    const MB = (b: number) => (b / 2 ** 20).toFixed(0);
    const ms = (s: { mean: number; p95: number; max: number }) => `${s.mean.toFixed(1)} avg ${s.p95.toFixed(1)} p95 ${s.max.toFixed(1)} max`;
    const c = renderer.domElement;
    text.textContent = [
      `loop ${rate(recent.length)}/s  drew ${rate(drawn.length)}/s`,
      `CPU ${drawn.length ? ms(cpu) : "idle"}`,
      `GPU ${!gpu ? "n/a (no timer query)" : gms.length ? ms(g) : "idle"}`,
      `calls ${last.calls}  tris ${(last.tris / 1e3).toFixed(0)}k`,
      `pts ${last.points}  lines ${last.lines}`,
      `geo ${info.memory.geometries}  tex ${info.memory.textures}  prog ${info.programs?.length ?? 0}`,
      `heap ${mem ? `${MB(mem.usedJSHeapSize)}/${MB(mem.jsHeapSizeLimit)} MB` : "n/a"}`,
      `${level()}  dpr ${renderer.getPixelRatio()}  ${c.width}×${c.height}`,
      card.slice(0, 40),
    ].join("\n");
    graph();
  }

  function graph() {
    const ctx = canvas.getContext("2d")!;
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const y = (ms: number) => H - (Math.min(ms, SCALE) / SCALE) * H;
    frames.slice(-W).forEach((f, i) => {
      const gpuBound = (f.gpu ?? 0) > f.cpu, v = Math.max(f.cpu, f.gpu ?? 0);
      ctx.fillStyle = (gpuBound ? "#ffb21a" : "#4aa3ff") + (f.drew ? "" : "55");
      ctx.fillRect(i, y(v), 1, H - y(v));
    });
    ctx.fillStyle = "#fff6";
    for (const ms of [1000 / 60, 1000 / 30]) ctx.fillRect(0, Math.round(y(ms)), W, 1);
  }

  return {
    begin() {
      t0 = performance.now();
      info.reset();
      gpu?.begin();
    },
    end(drew: boolean) {
      const f: Frame = { at: t0, cpu: performance.now() - t0, drew };
      gpu?.end(f);
      frames.push(f);
      if (frames.length > KEEP) frames.shift();
      if (drew) last = { calls: info.render.calls, tris: info.render.triangles, points: info.render.points, lines: info.render.lines };
    },
  };
}
