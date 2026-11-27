// Render /promo to an MP4, frame by frame (deterministic, 60 fps).
// Usage: serve the static build on :4173, then `node scripts/render-promo.mjs [out.mp4]`.
// Needs Google Chrome and ffmpeg. Uses the DevTools protocol directly (no extra packages).
import { spawn, execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const OUT = process.argv[2] ?? "docs/brand/kin-promo.mp4";
const URL = process.env.PROMO_URL ?? "http://127.0.0.1:4173/promo/?capture=1";
const FPS = 60;
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9333;
const frames = mkdtempSync(join(tmpdir(), "kin-promo-"));
const profile = mkdtempSync(join(tmpdir(), "kin-chrome-"));

const chrome = spawn(CHROME, [
  "--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  "--window-size=1920,1080", "--hide-scrollbars", "--force-device-scale-factor=1",
  "--disable-gpu-vsync", "--run-all-compositor-stages-before-draw", "about:blank",
], { stdio: "ignore" });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let target;
for (let i = 0; i < 50 && !target; i++) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
    target = list.find((t) => t.type === "page");
  } catch { await sleep(200); }
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pending = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
};
const send = (method, params = {}) => new Promise((res, rej) => {
  const i = ++id;
  pending.set(i, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result)));
  ws.send(JSON.stringify({ id: i, method, params }));
});
const evalJS = async (expr) => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result.value;

await send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await send("Page.enable");
await send("Page.navigate", { url: URL });
for (let i = 0; i < 100; i++) {
  if (await evalJS("!!(window.__promo && window.__promo.ready)")) break;
  await sleep(150);
}
await sleep(600);
const dur = await evalJS("window.__promo.duration");
const total = Math.ceil(dur * FPS);
console.log(`rendering ${total} frames (${dur.toFixed(2)} s)…`);
for (let f = 0; f <= total; f++) {
  await evalJS(`window.__promo.seek(${(f / FPS).toFixed(5)})`);
  const { data } = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  writeFileSync(join(frames, `f${String(f).padStart(5, "0")}.png`), Buffer.from(data, "base64"));
  if (f % 60 === 0) process.stdout.write(`${f}/${total}\r`);
}
ws.close();
chrome.kill();
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", join(frames, "f%05d.png"),
  "-c:v", "libx264", "-preset", "slow", "-crf", "15", "-pix_fmt", "yuv420p", "-movflags", "+faststart", OUT], { stdio: "inherit" });
rmSync(frames, { recursive: true, force: true });
rmSync(profile, { recursive: true, force: true });
console.log(`\nsaved ${OUT}`);
