/* Chats ("threads"). Every message belongs to one chat; all chats share one memory.
 * New messages store their chat id. Older messages (from before chat ids) are grouped by the
 * legacy boundaries chatStarts/chatSince, so nothing is lost. */
import { db, getSettings, patchSettings } from "./db";
import type { Message, Settings } from "./types";

export function legacyBounds(s?: Pick<Settings, "chatStarts" | "chatSince">) {
  return [...new Set([0, ...(s?.chatStarts ?? []), s?.chatSince ?? 0])].sort((a, b) => a - b);
}

/** The chat a message belongs to. */
export function threadOf(m: Message, bounds: number[]) {
  if (m.thread != null) return m.thread;
  let id = bounds[0] ?? 0;
  for (const b of bounds) if (m.at >= b) id = b;
  return id;
}

export const activeThread = (s?: Settings) => s?.activeThread ?? s?.chatSince ?? 0;

export async function getActiveThread() {
  return activeThread(await getSettings());
}

/** Messages of one chat, oldest first. */
export async function threadMessages(id: number, limit?: number) {
  const s = await getSettings();
  const bounds = legacyBounds(s);
  const all = (await db.messages.orderBy("at").toArray()).filter((m) => threadOf(m, bounds) === id);
  return limit ? all.slice(-limit) : all;
}

export async function startNewChat() {
  const id = await getActiveThread();
  const has = (await threadMessages(id)).length > 0;
  if (has) await patchSettings({ activeThread: Date.now() });
}

export const openChat = (id: number) => patchSettings({ activeThread: id });
