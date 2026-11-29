/* Read-aloud with the browser's built-in speechSynthesis: no network, no API key, works offline. */
import { noDashes } from "./ai";

export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;

export function englishVoices(): SpeechSynthesisVoice[] {
  if (!canSpeak()) return [];
  return speechSynthesis
    .getVoices()
    .filter((v) => v.lang.toLowerCase().startsWith("en"))
    .sort((a, b) => Number(b.localService) - Number(a.localService) || a.name.localeCompare(b.name));
}

/** Strip emoji and markdown so the voice reads only words. */
function plain(text: string) {
  return noDashes(text)
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "")
    .replace(/[*_#>`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function speak(text: string, opts: { voice?: string; rate?: number } = {}) {
  if (!canSpeak() || !text.trim()) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(plain(text));
  const v = englishVoices().find((x) => x.name === opts.voice);
  if (v) u.voice = v;
  u.lang = v?.lang ?? "en-US";
  u.rate = opts.rate ?? 1;
  speechSynthesis.speak(u);
}

export const stopSpeaking = () => canSpeak() && speechSynthesis.cancel();
