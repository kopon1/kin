// Original soundtrack for the Kin promo, synthesized from scratch (no samples, royalty-free).
// Soft chord pad + plucky arpeggio + gentle beat, with pops / whooshes / chimes on the
// animation cues exported by render-promo.mjs.
// Usage: node scripts/promo-audio.mjs <cues.json> <out.wav>
import { readFileSync, writeFileSync } from "node:fs";

const [cuesPath, outPath] = process.argv.slice(2);
const { duration, cues } = JSON.parse(readFileSync(cuesPath, "utf8"));
const SR = 48000;
const N = Math.ceil((duration + 0.2) * SR);
const L = new Float32Array(N);
const Rch = new Float32Array(N);
const TAU = Math.PI * 2;
let seed = 12345;
const noise = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) * 2 - 1;
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const add = (i, l, r = l) => {
  if (i >= 0 && i < N) {
    L[i] += l;
    Rch[i] += r;
  }
};

// ── instruments ───────────────────────────────────────────────────────────
function pad(t0, t1, notes, level = 0.05) {
  const a = 0.45, rel = 0.9;
  for (const n of notes) {
    const f = hz(n);
    let lp = 0;
    for (let i = Math.floor(t0 * SR); i < Math.min(N, (t1 + rel) * SR); i++) {
      const t = i / SR - t0;
      const env = Math.min(1, t / a) * (i / SR > t1 ? Math.max(0, 1 - (i / SR - t1) / rel) : 1);
      const raw = Math.sin(TAU * f * 1.0017 * t) + 0.25 * Math.sin(TAU * f * 2 * t) + Math.sin(TAU * f * 0.9983 * t);
      lp += 0.18 * (raw - lp); // soften
      const v = lp * env * level;
      add(i, v * 0.9, v * 1.1 * (Math.sin(TAU * 0.3 * t) * 0.1 + 0.95));
    }
  }
}
function pluck(t0, midi, level = 0.11, pan = 0) {
  const f = hz(midi);
  for (let i = Math.floor(t0 * SR); i < Math.min(N, (t0 + 0.9) * SR); i++) {
    const t = i / SR - t0;
    const v = (Math.sin(TAU * f * t) * Math.exp(-t * 7) + 0.3 * Math.sin(TAU * f * 2 * t) * Math.exp(-t * 13) + 0.08 * Math.sin(TAU * f * 3 * t) * Math.exp(-t * 20)) * level * Math.min(1, t / 0.004);
    add(i, v * (1 - pan), v * (1 + pan));
  }
}
function kick(t0, level = 0.32) {
  let ph = 0;
  for (let i = Math.floor(t0 * SR); i < Math.min(N, (t0 + 0.35) * SR); i++) {
    const t = i / SR - t0;
    const f = 45 + 75 * Math.exp(-t * 28);
    ph += (TAU * f) / SR;
    add(i, Math.sin(ph) * Math.exp(-t * 9) * level);
  }
}
function shaker(t0, level = 0.025) {
  let prev = 0;
  for (let i = Math.floor(t0 * SR); i < Math.min(N, (t0 + 0.06) * SR); i++) {
    const t = i / SR - t0;
    const n = noise();
    const hp = n - prev;
    prev = n;
    add(i, hp * Math.exp(-t * 60) * level * 0.8, hp * Math.exp(-t * 60) * level);
  }
}
function pop(t0, f0, level = 0.22) {
  let ph = 0;
  for (let i = Math.floor(t0 * SR); i < Math.min(N, (t0 + 0.16) * SR); i++) {
    const t = i / SR - t0;
    const f = f0 * (1 + 0.7 * Math.min(1, t / 0.045));
    ph += (TAU * f) / SR;
    add(i, Math.sin(ph) * Math.exp(-t * 32) * level * Math.min(1, t / 0.002));
  }
}
function tick(t0, f = 2600, level = 0.06) {
  for (let i = Math.floor(t0 * SR); i < Math.min(N, (t0 + 0.03) * SR); i++) {
    const t = i / SR - t0;
    add(i, Math.sin(TAU * f * t) * Math.exp(-t * 180) * level);
  }
}
function key(t0, level = 0.05) {
  let lp = 0;
  for (let i = Math.floor(t0 * SR); i < Math.min(N, (t0 + 0.02) * SR); i++) {
    const t = i / SR - t0;
    lp += 0.5 * (noise() - lp);
    add(i, lp * Math.exp(-t * 300) * level);
  }
}
function whoosh(t0, len = 0.5, level = 0.16) {
  let lp = 0, lp2 = 0;
  for (let i = Math.floor(t0 * SR); i < Math.min(N, (t0 + len) * SR); i++) {
    const u = (i / SR - t0) / len;
    const env = Math.sin(Math.PI * u) ** 2;
    const cutoff = 0.02 + 0.25 * Math.sin(Math.PI * u);
    lp += cutoff * (noise() - lp);
    lp2 += cutoff * (lp - lp2);
    const v = lp2 * env * level * 2.2;
    add(i, v * (1.2 - u), v * (0.2 + u)); // pans left → right
  }
}
function glide(t0, f0, f1, len, level = 0.1) {
  let ph = 0;
  for (let i = Math.floor(t0 * SR); i < Math.min(N, (t0 + len + 0.4) * SR); i++) {
    const t = i / SR - t0;
    const u = Math.min(1, t / len);
    const f = f0 * (f1 / f0) ** (u * u * (3 - 2 * u));
    ph += (TAU * f) / SR;
    const env = Math.min(1, t / 0.05) * (t > len ? Math.exp(-(t - len) * 8) : 1);
    add(i, Math.sin(ph) * env * level);
  }
}
function bell(t0, midi, level = 0.08, decay = 1.6) {
  const f = hz(midi);
  for (let i = Math.floor(t0 * SR); i < Math.min(N, (t0 + decay * 2.5) * SR); i++) {
    const t = i / SR - t0;
    const v = (Math.sin(TAU * f * t) + 0.45 * Math.sin(TAU * f * 2.76 * t) * Math.exp(-t * 3) + 0.2 * Math.sin(TAU * f * 5.4 * t) * Math.exp(-t * 6)) * Math.exp(-t / decay * 2) * level * Math.min(1, t / 0.003);
    add(i, v * 0.95, v * 1.05);
  }
}

// ── music ─────────────────────────────────────────────────────────────────
const BEAT = 0.5; // 120 BPM
const C = [48, 55, 59, 62, 64]; // Cmaj9
const Am = [45, 52, 55, 59, 60]; // Am9-ish
const F = [41, 48, 52, 55, 57]; // Fmaj9
const G = [43, 50, 54, 57, 59]; // G6/9
const findCue = (k) => cues.find((c) => c.kind === k)?.t;
const endT = findCue("end") ?? duration - 1.5;
// short promo: the fixed progression; longer cuts loop C–Am–F–G every 8 s until the end card
const prog =
  duration > 20
    ? Array.from({ length: Math.ceil(endT / 2) }, (_, i) => [i * 2, Math.min(endT, i * 2 + 2), [C, Am, F, G][i % 4]])
    : [
        [0, 2, C],
        [2, 4, Am],
        [4, 6, F],
        [6, 8, G],
        [8, 10, C],
        [10, 12, Am],
        [12, endT, F],
      ];
for (const [a, b, ch] of prog) pad(a, Math.min(b, endT), ch, a === 0 ? 0.035 : 0.045);
pad(endT, duration, [48, 55, 60, 64, 67, 71], 0.05);

const grooveStart = 1.95;
for (let t = grooveStart; t < endT - 0.01; t += BEAT) {
  const beatIdx = Math.round((t - grooveStart) / BEAT);
  kick(t, beatIdx % 2 === 0 ? 0.3 : 0.18);
  shaker(t + BEAT / 2);
}
// arpeggio in eighths, pentatonic-friendly chord tones up an octave
for (let t = grooveStart; t < endT - 0.01; t += BEAT / 2) {
  const ch = prog.find(([a, b]) => t >= a && t < b)?.[2] ?? C;
  const step = Math.round((t - grooveStart) / (BEAT / 2));
  const pattern = [2, 3, 4, 3, 1, 3, 4, 2];
  const n = ch[pattern[step % pattern.length]] + 24;
  pluck(t, n, step % 4 === 0 ? 0.09 : 0.065, step % 2 ? 0.25 : -0.25);
}

// ── sound design on cues ──────────────────────────────────────────────────
const CHIMES = [84, 86, 88, 91, 93];
for (const { t, kind } of cues) {
  if (kind === "pop-low") pop(t, 300, 0.28);
  else if (kind === "pop") pop(t, 520);
  else if (kind === "pop-hi") pop(t, 860, 0.16);
  else if (kind === "tick") tick(t);
  else if (kind === "key") key(t);
  else if (kind === "whoosh") whoosh(t - 0.12, 0.55);
  else if (kind === "swish") whoosh(t, 0.3, 0.09);
  else if (kind === "bloom") glide(t, 320, 960, 0.45, 0.09);
  else if (kind.startsWith("chime")) bell(t, CHIMES[Number(kind.slice(5)) % 5], 0.06, 1.1);
  else if (kind === "end") [72, 76, 79, 84].forEach((m, i) => bell(t + i * 0.05, m, 0.07, 2.2));
}

// ── master: fades, soft clip, normalize, 16-bit stereo WAV ────────────────
const fadeOut = 1.0;
let peak = 0;
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const g = Math.min(1, t / 0.03) * Math.min(1, Math.max(0, (duration - t) / fadeOut));
  L[i] = Math.tanh(L[i] * g * 1.4);
  Rch[i] = Math.tanh(Rch[i] * g * 1.4);
  peak = Math.max(peak, Math.abs(L[i]), Math.abs(Rch[i]));
}
const norm = 0.89 / (peak || 1);
const buf = Buffer.alloc(44 + N * 4);
buf.write("RIFF", 0);
buf.writeUInt32LE(36 + N * 4, 4);
buf.write("WAVEfmt ", 8);
buf.writeUInt32LE(16, 16);
buf.writeUInt16LE(1, 20);
buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(SR, 24);
buf.writeUInt32LE(SR * 4, 28);
buf.writeUInt16LE(4, 32);
buf.writeUInt16LE(16, 34);
buf.write("data", 36);
buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  buf.writeInt16LE(Math.round(L[i] * norm * 32767), 44 + i * 4);
  buf.writeInt16LE(Math.round(Rch[i] * norm * 32767), 46 + i * 4);
}
writeFileSync(outPath, buf);
console.log(`saved ${outPath} (${duration.toFixed(2)} s, ${cues.length} cues)`);
