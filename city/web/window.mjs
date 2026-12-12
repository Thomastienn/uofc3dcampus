// The moving test in a real Chrome window, not headless: node window.mjs <tag>
import puppeteer from "puppeteer-core";
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const [tag = "w"] = process.argv.slice(2);
mkdirSync("shots", { recursive: true });
const sh = spawn("./chrome.sh", ["?cam=plaza"], { stdio: "ignore", env: { ...process.env, PORT: "8131", FLAGS: "--remote-debugging-port=9333" } });
let b;
for (let i = 0; i < 60 && !b; i++) {
  await new Promise((r) => setTimeout(r, 1000));
  b = await puppeteer.connect({ browserURL: "http://127.0.0.1:9333", defaultViewport: null, protocolTimeout: 300000 }).catch(() => null);
}
if (!b) {
  sh.kill();
  throw new Error("Chrome did not start, run ./chrome.sh by hand to see why");
}
try {
  const p = (await b.pages()).find((x) => x.url().includes(":8131"));
  await p.bringToFront();
  await p.waitForFunction("window.city?.result.total > 0", { timeout: 200000, polling: 500 });
  const { pics, ...said } = await p.evaluate(readFileSync("motion.js", "utf8"));
  for (const [k, v] of Object.entries(pics)) writeFileSync(`shots/${tag}_${k}.png`, Buffer.from(v.split(",")[1], "base64"));
  console.log(await p.evaluate("city.result.gpu"));
  for (const [k, v] of Object.entries(said)) console.log(k, JSON.stringify(v));
} finally {
  await b.close();
}
