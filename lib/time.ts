export const MIN = 60_000;
export const HOUR = 60 * MIN;
export const DAY = 24 * HOUR;

export function dayKey(t: number | Date = Date.now()) {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function startOfDay(t: number | Date = Date.now()) {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}
export function atTime(day: number, hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  const d = new Date(startOfDay(day));
  d.setHours(h, m || 0, 0, 0);
  return d.getTime();
}
export function minutesOf(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + (m || 0);
}
export function fmtTime(t: number) {
  return new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}
export function fmtHHMM(hhmm: string) {
  return fmtTime(atTime(Date.now(), hhmm));
}
export function fmtDay(t: number) {
  return new Date(t).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
}
export function relDay(t: number) {
  const diff = Math.round((startOfDay(t) - startOfDay()) / DAY);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  if (diff > 1 && diff < 7) return new Date(t).toLocaleDateString([], { weekday: "long" });
  return fmtDay(t);
}
export function partOfDay(t = Date.now()) {
  const h = new Date(t).getHours();
  return h < 5 ? "night" : h < 12 ? "morning" : h < 17 ? "afternoon" : h < 22 ? "evening" : "night";
}
/** true if minute-of-day m is within [start, end) wrapping past midnight */
export function inWindow(m: number, start: number, end: number) {
  return start <= end ? m >= start && m < end : m >= start || m < end;
}
