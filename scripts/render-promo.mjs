// Render /promo to a silent MP4, frame by frame (deterministic, 60 fps), and save its sound cues.
// Usage: serve the static build on :4173, then
//   node scripts/render-promo.mjs [out.mp4] [wide|square|vertical]
// Needs Google Chrome and ffmpeg. Uses the DevTools protocol directly (no extra packages).
import { spawn, execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const OUT = process.argv[2] ?? "docs/brand/kin-promo.mp4";
const FORMAT = process.argv[3] ?? "wide";
const SIZES = { wide: [1920, 1080], square: [1080, 1080], vertical: [1080, 1920] };
const [VW, VH] = SIZES[FORMAT];
const URL = (process.env.PROMO_URL ?? "http://127.0.0.1:4173/promo/") + `?capture=1&format=${FORMAT}`;
const FPS = Number(process.env.FPS ?? 60);
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9333;
const frames = mkdtempSync(join(tmpdir(), "kin-promo-"));
const profile = mkdtempSync(join(tmpdir(), "kin-chrome-"));

const chrome = spawn(CHROME, [
  "--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  `--window-size=${VW},${VH}`, "--hide-scrollbars", "--force-device-scale-factor=1",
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

await send("Emulation.setDeviceMetricsOverride", { width: VW, height: VH, deviceScaleFactor: 1, mobile: false });
await send("Page.enable");
await send("Page.navigate", { url: URL });
for (let i = 0; i < 100; i++) {
  if (await evalJS("!!(window.__promo && window.__promo.ready)")) break;
  await sleep(150);
}
await sleep(600);
const dur = await evalJS("window.__promo.duration");
const cues = await evalJS("window.__promo.cues");
writeFileSync(OUT.replace(/\.mp4$/, ".cues.json"), JSON.stringify({ duration: dur, cues }, null, 1));
const total = Math.ceil(dur * FPS);
if (process.env.AT) {
  // AT=1.2,5,9 → jump straight to those moments (no frame stepping) and save PNGs, for layout checks
  for (const t of process.env.AT.split(",").map(Number)) {
    await evalJS(`window.__promo.seek(${t})`);
    const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 70 });
    writeFileSync(OUT.replace(/\.mp4$/, `-${t.toFixed(2).padStart(6, "0")}.jpg`), Buffer.from(data, "base64"));
  }
  ws.close(); chrome.kill(); process.exit(0);
}
// STILLS=2.9,5.6 → only save those moments as PNGs next to OUT (quick layout check)
if (process.env.STILLS) {
  for (const t of process.env.STILLS.split(",").map(Number)) {
    for (let f = 0; f <= Math.round(t * FPS); f++) await evalJS(`window.__promo.seek(${(f / FPS).toFixed(5)})`);
    const { data } = await send("Page.captureScreenshot", { format: "png" });
    writeFileSync(OUT.replace(/\.mp4$/, `-${t}.png`), Buffer.from(data, "base64"));
  }
  ws.close();
  chrome.kill();
  process.exit(0);
}
console.log(`[${FORMAT} ${VW}×${VH}] rendering ${total} frames (${dur.toFixed(2)} s)…`);
const F0 = Math.round((Number(process.env.FROM ?? 0)) * FPS);
for (let f = F0; f <= total; f++) {
  await evalJS(`window.__promo.seek(${(f / FPS).toFixed(5)})`);
  const { data } = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  writeFileSync(join(frames, `f${String(f - F0).padStart(5, "0")}.png`), Buffer.from(data, "base64"));
  if (f % 60 === 0) process.stdout.write(`${f}/${total}\r`);
}
ws.close();
chrome.kill();
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", join(frames, "f%05d.png"),
  "-c:v", "libx264", "-preset", "slow", "-crf", "15", "-pix_fmt", "yuv420p", "-movflags", "+faststart", OUT], { stdio: "inherit" });
rmSync(frames, { recursive: true, force: true });
rmSync(profile, { recursive: true, force: true });
console.log(`\nsaved ${OUT}`);
