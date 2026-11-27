// Build the promo pack: 16:9, 1:1 and 9:16 MP4s with music and silent, soundtrack, posters, zip.
// Usage: pnpm build, serve out/ on :4173, then `node scripts/promo-pack.mjs`.
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, existsSync } from "node:fs";

const DIR = "docs/brand/promo";
mkdirSync(DIR, { recursive: true });
const run = (cmd, args) => execFileSync(cmd, args, { stdio: "inherit" });
const formats = [
  ["wide", "16x9"],
  ["square", "1x1"],
  ["vertical", "9x16"],
];
for (const [fmt, tag] of formats) {
  const silent = `${DIR}/kin-promo-${tag}-silent.mp4`;
  const cues = silent.replace(/\.mp4$/, ".cues.json");
  const wav = `${DIR}/kin-promo-${tag}.wav`;
  run("node", ["scripts/render-promo.mjs", silent, fmt]);
  run("node", ["scripts/promo-audio.mjs", cues, wav]);
  run("ffmpeg", ["-y", "-loglevel", "error", "-i", silent, "-i", wav, "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", `${DIR}/kin-promo-${tag}.mp4`]);
  run("ffmpeg", ["-y", "-loglevel", "error", "-sseof", "-0.6", "-i", silent, "-frames:v", "1", `${DIR}/kin-promo-${tag}-poster.png`]);
  if (tag === "16x9") run("ffmpeg", ["-y", "-loglevel", "error", "-i", wav, "-c:a", "libmp3lame", "-b:a", "256k", `${DIR}/kin-promo-soundtrack.mp3`]);
  rmSync(wav);
  rmSync(cues);
}
if (existsSync("docs/brand/kin-promo-pack.zip")) rmSync("docs/brand/kin-promo-pack.zip");
run("zip", ["-qj", "docs/brand/kin-promo-pack.zip", ...formats.flatMap(([, t]) => [`${DIR}/kin-promo-${t}.mp4`, `${DIR}/kin-promo-${t}-silent.mp4`, `${DIR}/kin-promo-${t}-poster.png`]), `${DIR}/kin-promo-soundtrack.mp3`]);
console.log("pack ready: docs/brand/promo/ and docs/brand/kin-promo-pack.zip");
