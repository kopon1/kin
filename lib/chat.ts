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

/** Delete a whole chat. If it was open, switch to the most recent remaining chat (or a fresh one). */
export async function deleteChat(id: number) {
  const s = await getSettings();
  const bounds = legacyBounds(s);
  const all = await db.messages.toArray();
  const ids = all.filter((m) => threadOf(m, bounds) === id).map((m) => m.id!).filter((x) => x != null);
  await db.messages.bulkDelete(ids);
  const titles = { ...(s.chatTitles ?? {}) };
  delete titles[String(id)];
  const patch: Partial<Settings> = { chatTitles: titles };
  if (activeThread(s) === id) {
    const rest = all.filter((m) => threadOf(m, bounds) !== id).sort((a, b) => b.at - a.at)[0];
    patch.activeThread = rest ? threadOf(rest, bounds) : Date.now();
  }
  await patchSettings(patch);
}

export async function renameChat(id: number, title: string) {
  const s = await getSettings();
  await patchSettings({ chatTitles: { ...(s.chatTitles ?? {}), [String(id)]: title.trim().slice(0, 80) } });
}

/** Delete one message; deleting your message also removes Kin's reply to it. */
export async function deleteMessage(m: Message) {
  if (m.id == null) return;
  const ids = [m.id];
  if (m.role === "user") {
    const next = await db.messages.where("at").above(m.at).first();
    if (next?.role === "kin" && next.thread === m.thread) ids.push(next.id!);
  }
  await db.messages.bulkDelete(ids);
}

/** Editing a message rewinds the chat to that point: it and everything after it in the chat go,
 *  and the edited text is sent again (like any AI chat). Returns the text to resend. */
export async function rewindTo(m: Message): Promise<NonNullable<Message["history"]>> {
  const s = await getSettings();
  const bounds = legacyBounds(s);
  const id = threadOf(m, bounds);
  const later = (await db.messages.where("at").aboveOrEqual(m.at).toArray()).filter((x) => threadOf(x, bounds) === id).sort((a, b) => a.at - b.at);
  await db.messages.bulkDelete(later.map((x) => x.id!).filter((x) => x != null));
  // keep what was there as an earlier version of this message
  const replies = later.filter((x) => x.id !== m.id && x.role === "kin").map((x) => ({ text: x.text, at: x.at }));
  return [...(m.history ?? []), { text: m.text, at: m.at, replies }];
}
