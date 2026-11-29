/* Read-aloud with a natural Gemini voice (Firebase AI Logic TTS). Cloud only: offline, Kin stays
 * quiet instead of falling back to the robotic built-in browser voice. */
import { isOnline, noDashes, synthesizeSpeech } from "./ai";

export const canSpeak = () => typeof window !== "undefined" && "AudioContext" in window;
export const speechAvailable = () => canSpeak() && isOnline();

let ctx: AudioContext | null = null;
let current: AudioBufferSourceNode | null = null;
let token = 0;

/** Strip emoji and markdown so the voice reads only words. */
function plain(text: string) {
  return noDashes(text)
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "")
    .replace(/[*_#>`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function pcmToBuffer(c: AudioContext, bytes: Uint8Array, rate: number) {
  const n = Math.floor(bytes.length / 2);
  const buf = c.createBuffer(1, n, rate);
  const ch = buf.getChannelData(0);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let i = 0; i < n; i++) ch[i] = view.getInt16(i * 2, true) / 32768;
  return buf;
}

export async function speak(text: string, opts: { voice?: string } = {}) {
  if (!speechAvailable() || !text.trim()) return false;
  const my = ++token;
  stopSpeaking();
  token = my;
  try {
    const audio = await synthesizeSpeech(plain(text).slice(0, 900), opts.voice);
    if (!audio || my !== token) return false;
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") await ctx.resume();
    const rate = Number(audio.mimeType.match(/rate=(\d+)/)?.[1] ?? 24000);
    const buffer = /wav/i.test(audio.mimeType)
      ? await ctx.decodeAudioData(audio.data.slice().buffer)
      : pcmToBuffer(ctx, audio.data, rate);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(ctx.destination);
    src.start();
    current = src;
    return true;
  } catch (e) {
    console.warn("[kin] speech failed", e);
    return false;
  }
}

export function stopSpeaking() {
  token++;
  try {
    current?.stop();
  } catch {}
  current = null;
}
