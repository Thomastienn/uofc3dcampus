// Does any shader of High read more textures than Windows, Mac and iPhone browsers allow in one? This PC and CI allow 32, so a 17th draws fine here
// and there the surface is not drawn at all.
// usage: node viewer/scripts/textures.mjs <app url> [angle=swiftshader|gl-egl]
import { createRequire } from "node:module";
const puppeteer = createRequire(new URL("../../city/web/package.json", import.meta.url))("puppeteer-core");
const MOST = 16;
const [app, angle = "swiftshader"] = process.argv.slice(2);
const Q = "?shot&quality=high&off=labels&";
// every surface outdoors with the night's, the rain's and the fall's textures; and a room
const views = [Q + "time=22:00&date=10-15&weather=8,rain#cam=-58,-394.5,12,8,255", "?explore&place=SB+146&quality=high&time=13:00&date=07-15&weather=20"];
const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: true, protocolTimeout: 300000, args: [`--use-angle=${angle}`, "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-gpu"] });
/** The view's programs, the one with the most textures in its fragment shader first. */
async function programs(view) {
  const p = await (await b.createBrowserContext()).newPage(); // its own window: a page behind another is not drawn
  await p.setViewport({ width: 320, height: 200 });
  await p.evaluateOnNewDocument(() => {
    const P = WebGL2RenderingContext.prototype, link = P.linkProgram;
    window.linked = [];
    for (const draw of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced"]) P[draw] = () => {}; // a shader is linked without it, and drawing in software takes minutes
    P.linkProgram = function (program) {
      link.call(this, program);
      const shader = this.getAttachedShaders(program).find((s) => this.getShaderParameter(s, this.SHADER_TYPE) === this.FRAGMENT_SHADER);
      window.linked.push({ gl: this, program, code: this.getShaderSource(shader) });
    };
  });
  await p.goto(`${app}/${view}`);
  await p.waitForFunction("document.documentElement.dataset.ready", { timeout: 280000, polling: 500 });
  return p.evaluate(() => window.linked.filter(({ gl, program }) => gl.isProgram(program)).map(({ gl, program, code }) => {
    const names = [];
    for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
      const u = gl.getActiveUniform(program, i), name = u.name.replace(/\[.*/, "");
      if (new RegExp(`uniform\\s+(\\w+\\s+)?[iu]?sampler\\w+\\s[^;]*\\b${name}\\b`).test(code)) names.push(...Array(u.size).fill(name));
    }
    return { shader: /SHADER_NAME (\w+)/.exec(code)?.[1] ?? (code.includes("define GROUND") ? "ground" : "unnamed"), names };
  }).sort((a, b) => b.names.length - a.names.length));
}
try {
  const found = await Promise.all(views.map(programs));
  if (found.some((f) => f.length < 10)) throw new Error("hardly any shaders seen: the check itself is broken");
  const all = found.flat(), over = all.filter((f) => f.names.length > MOST);
  for (const f of over) console.error(`${f.shader}: ${f.names.length} textures, ${MOST} allowed: ${f.names.join(" ")}`);
  console.log(`textures: ${all.length} shaders, at most ${Math.max(...all.map((f) => f.names.length))} in one`);
  process.exitCode = +(over.length > 0);
} finally {
  await b.close();
}
