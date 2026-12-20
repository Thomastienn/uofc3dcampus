// usage: node sheet-rise.mjs <session> <up200|up100|tap|body|down>   on a phone page with a card open (features/README.md).
// Prints the sheet's top per animation frame, with the finger's y; touch goes through CDP. The check of viewer/patches/.
import { execFileSync } from "node:child_process";
const [session, gesture] = process.argv.slice(2);
const ab = (...a) => execFileSync("agent-browser", ["--session", session, ...a], { encoding: "utf8" }).trim().split("\n").at(-1);
const ws = new WebSocket(ab("get", "cdp-url"));
await new Promise((r) => (ws.onopen = r));
let id = 0; const wait = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } };
let sid;
const send = (method, params = {}) => new Promise((r) => { wait.set(++id, (d) => { if (d.error) console.error(method, d.error); r(d.result); }); ws.send(JSON.stringify({ id, method, params, ...(sid && { sessionId: sid }) })); });
const { targetInfos } = await send("Target.getTargets");
const t = targetInfos.find((x) => x.type === "page" && x.url.includes("localhost"));
({ sessionId: sid } = await send("Target.attachToTarget", { targetId: t.targetId, flatten: true }));
const ev = async (e) => (await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true })).result.value;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const touch = (type, x, y) => send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }] });
const box = await ev(`(() => { const s = document.querySelector('.astryx-bottom-sheet'), r = s.getBoundingClientRect(); return { top: r.top, h: r.height }; })()`);
await ev(`(() => { const s = document.querySelector('.astryx-bottom-sheet'); window.__log = []; window.__finger = null; window.__on = true;
  for (const n of ['touchstart','touchmove','touchend']) window.addEventListener(n, (e) => { window.__finger = n === 'touchend' ? 'up' : Math.round(e.touches[0].clientY); }, { capture: true, passive: true });
  const t0 = performance.now(); const f = () => { __log.push([Math.round(performance.now() - t0), Math.round(s.getBoundingClientRect().top * 10) / 10, __finger]); if (__on) requestAnimationFrame(f); }; requestAnimationFrame(f); })()`);
const x = 195, handle = box.top + 12, body = Math.min(box.top + 120, 800);
// steps of 10 px about every frame, then a hold so the release is slow
const drag = async (from, by, hold = 150) => { await touch("touchStart", x, from); const n = Math.round(Math.abs(by) / 10);
  for (let i = 1; i <= n; i++) { await touch("touchMove", x, from + (by * i) / n); await sleep(16); }
  await sleep(hold); await touch("touchEnd"); };
await sleep(100);
const g = { up200: () => drag(handle, -200), up100: () => drag(handle, -100), tap: async () => { await touch("touchStart", x, handle); await sleep(40); await touch("touchEnd"); }, body: () => drag(body, -150, 0), down: () => drag(handle, +(process.env.BY ?? 200)) }[gesture];
await g(); await sleep(1200);
await ev("window.__on = false");
const log = await ev("window.__log");
// squash runs of one value
const out = []; for (const [t, y, f] of log) { const l = out.at(-1); if (l && l[1] === y && l[2] === f) l[3] = t; else out.push([t, y, f, t]); }
console.log(`${gesture} start top=${box.top.toFixed(1)} end top=${log.at(-1)[1]}`);
console.log(out.map(([a, y, f, b]) => `${a}${b !== a ? "-" + b : ""}:${y}${f !== null ? "/" + f : ""}`).join(" "));
// release onwards
const k = log.findIndex((r) => r[2] === "up"), post = log.slice(k);
const tops = [...new Set(post.map((r) => r[1]))], lo = Math.min(...post.map(r => r[1])), hi = Math.max(...post.map(r => r[1]));
const start = log[0][1], final = log.at(-1)[1], mid = post.filter((r, i) => r[1] !== final && (i === 0 || r[1] !== post[i - 1][1]));
let errs = []; for (const [, y, f] of log) if (typeof f === "number") errs.push(Math.abs((y - start) - (f - Math.round(handle))));
console.log(`max finger error ${Math.max(...errs).toFixed(1)} px; after release ${tops.length} distinct tops, range ${lo}..${hi}; moving ${post.find((r) => r[1] !== post[0][1])?.[0]}..${post.findLast((r) => r[1] !== final)?.[0]} ms`);
ws.close();
