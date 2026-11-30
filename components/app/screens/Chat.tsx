import { useEffect, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUp, Check, ChevronLeft, ChevronRight, Copy, History, ImagePlus, MoreHorizontal, Pencil, SquarePen, Trash2, X } from "lucide-react";
import { db } from "@/lib/db";
import { runJob, useJob } from "@/lib/jobs";
import { sendMessage, sendPhoto, maybeProactive } from "@/lib/assistant";
import { toJpeg } from "@/lib/vision";
import { typed } from "@/lib/typewriter";
import { aiAvailability, noDashes } from "@/lib/ai";
import { LOW_ALERT, urgentAlert } from "@/lib/safety";
import type { Message } from "@/lib/types";
import { fmtTime, relDay } from "@/lib/time";
import { useOnline } from "@/lib/hooks";
import { Kin, type KinMood } from "@/components/kin/Kin";
import { KinMark } from "@/components/kin/KinMark";
import { SourceBadge, MemoryChip } from "@/components/ui/SourceBadge";
import { SafetyCard } from "../SafetyCard";
import { cn } from "@/lib/cn";
import { ChatMenu } from "../ChatMenu";
import { ScanSheet } from "../ScanSheet";
import { QuickAdd } from "./Log";
import { kinReact } from "@/lib/kinBus";
import { aiSuggestions, contextualSuggestions, isLogSuggestion, pickDistinct } from "@/lib/suggest";
import { activeThread, deleteChat, legacyBounds, openChat, renameChat, rewindTo, startNewChat, threadOf } from "@/lib/chat";
import { buildContext } from "@/lib/context";
import type { Nav } from "../nav";

export function Chat({ pending, onPendingUsed, nav }: { pending?: string | null; onPendingUsed?: () => void; nav: Nav }) {
  // Only the current thread is shown; "New chat" moves chatSince forward. Memories carry over.
  // Every message belongs to a chat; switching chats is free and they all share one memory.
  const settingsQ = useLiveQuery(() => db.settings.get("app"), []);
  const bounds = legacyBounds(settingsQ);
  const active = activeThread(settingsQ);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [menuFor, setMenuFor] = useState<number | null>(null);
  const [renaming, setRenaming] = useState<number | null>(null);
  const [renameVal, setRenameVal] = useState("");
  useEffect(() => {
    if (menuFor == null) return;
    const close = (e: PointerEvent) => !(e.target as HTMLElement).closest(".group\\/row") && setMenuFor(null);
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [menuFor]);
  const allMsgsQ = useLiveQuery(() => db.messages.orderBy("at").toArray(), []);
  // wait for both messages and settings (the active chat) before drawing the list, or the empty
  // greeting flashes and then gets replaced by the conversation
  const loaded = allMsgsQ !== undefined && settingsQ !== undefined;
  // only messages that arrive while you're looking animate in; opening a chat shows it settled
  const [openedAt] = useState(() => Date.now());
  const allMsgs = allMsgsQ ?? [];
  const messages = allMsgs.filter((m) => threadOf(m, bounds) === active);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const memoryCount = useLiveQuery(() => db.memories.count(), [], 0);
  const earlier = allMsgs.length - messages.length;
  const [text, setText] = useState("");
  // the reply runs as a background job: switch screens mid-reply and it still finishes,
  // and coming back shows the live progress
  const job = useJob("chat");
  const busy = job?.status === "running" ? ((job.phase as "extracting" | "thinking" | "streaming" | undefined) ?? "extracting") : null;
  const draft = job?.status === "running" ? job.draft ?? "" : "";
  const [status, setStatus] = useState("");
  const [mood, setMood] = useState<KinMood>("idle");
  const [logging, setLogging] = useState(false);
  const [scanning, setScanning] = useState(false);
  const online = useOnline();
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const sentPending = useRef(false);
  const [attached, setAttached] = useState<Awaited<ReturnType<typeof toJpeg>> | null>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    maybeProactive();
    // open ready to type (not on touch screens, where it would pop the keyboard over the chat)
    if (matchMedia("(pointer: fine)").matches) setTimeout(() => inputRef.current?.focus(), 80);
    // typing anywhere on the chat screen goes into the box
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1) return;
      if (t.closest("input, textarea, select, [contenteditable], [role=dialog]")) return;
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    aiAvailability().then((a) =>
      setStatus(
        a.device === "available"
          ? "On-device AI ready · private"
          : a.firebaseConfigured && a.online
            ? "Cloud AI · on-device not ready"
            : "Offline rules · still logging and remembering",
      ),
    );
  }, [online]);
  // first paint lands at the bottom instantly (a smooth scroll from the top looked like the screen breaking);
  // only new messages after that glide in
  const settled = useRef(false);
  useEffect(() => {
    if (!settled.current) {
      if (!messages.length) return;
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
      requestAnimationFrame(() => listRef.current?.scrollTo({ top: listRef.current.scrollHeight }));
      settled.current = true;
      return;
    }
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length, draft, busy]);

  const send = async (raw: string, history?: Message["history"]) => {
    const t = raw.trim();
    if (attached && !history) return sendAttached(t);
    if (!t || busy) return;
    setText("");
    setMood("thinking");
    try {
      const r = await runJob("chat", (up) =>
        sendMessage(t, { onPhase: (phase) => up({ phase }), onDraft: (draft) => up({ draft }), onSteps: (partial) => up({ partial }), onSafety: (safety) => up({ safety }), history }),
      );
      if (!r) return;
      setMood(r.safety ? "concerned" : r.chips.length ? "happy" : "idle");
      if (r.safety) kinReact("sad");
      else if (r.chips.some((c) => c.kind === "remembered")) kinReact("love");
      else if (r.chips.length) kinReact("success");
      setTimeout(() => setMood("idle"), 3500);
    } catch (e) {
      console.error(e);
      setMood("concerned");
      kinReact("oops");
    } finally {
      inputRef.current?.focus();
    }
  };

  const photoRef = useRef<HTMLInputElement>(null);
  const attach = async (f?: File | null) => {
    if (!f || !f.type.startsWith("image/")) return;
    try {
      setAttached(await toJpeg(f));
    } catch {
      kinReact("oops");
    }
    if (photoRef.current) photoRef.current.value = "";
    inputRef.current?.focus();
  };
  const sendAttached = async (caption: string) => {
    if (!attached || busy) return;
    const img = attached;
    setAttached(null);
    setText("");
    setMood("thinking");
    try {
      const r = await runJob("chat", (up) => sendPhoto(img, caption, { onPhase: (phase) => up({ phase }) }));
      if (r) {
        setMood(r.safety ? "concerned" : r.chips.length ? "happy" : "idle");
        kinReact(r.safety ? "sad" : r.chips.length ? "success" : "oops");
      }
      setTimeout(() => setMood("idle"), 3500);
    } catch (e) {
      console.error(e);
      setMood("concerned");
    } finally {
      inputRef.current?.focus();
    }
  };

  useEffect(() => {
    if (pending && !sentPending.current) {
      sentPending.current = true;
      send(pending);
      onPendingUsed?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending]);

  const focusInput = () => setTimeout(() => inputRef.current?.focus(), 60);
  const newChat = async () => {
    if (busy) return;
    await startNewChat();
    focusInput();
  };

  const recent = messages.slice(-2).map((m) => `${m.role === "user" ? "User" : "Kin"}: ${m.text}`).join("\n");
  // suggestions from their own data first, then personalised by the model (Nano or cloud)
  useEffect(() => {
    if (busy) return;
    let alive = true;
    contextualSuggestions().then((x) => alive && setSuggestions(pickDistinct(x, 3)));
    const t = setTimeout(async () => {
      if (!recent) return;
      const ctx = await buildContext(recent, { turns: 4, logsDays: 1 });
      const ai = await aiSuggestions(ctx.text, recent);
      // follow-up questions first (they're about what you just talked about), then the essentials
      if (alive && ai) setSuggestions((cur) => pickDistinct([...ai, ...cur], 3));
    }, 600);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [busy, active, recent]);

  // chats, most recent activity first (the open one is listed even while empty)
  const byThread = new Map<number, Message[]>();
  for (const m of allMsgs) {
    const id = threadOf(m, bounds);
    byThread.set(id, [...(byThread.get(id) ?? []), m]);
  }
  if (!byThread.has(active)) byThread.set(active, []);
  const threads = [...byThread.entries()]
    .map(([id, ms]) => {
      const firstUser = ms.find((m) => m.role === "user");
      const custom = settingsQ?.chatTitles?.[String(id)];
      return { id, count: ms.length, title: custom || (firstUser?.text ?? (ms.length ? ms[0].text : "New chat")).slice(0, 60), at: ms[ms.length - 1]?.at ?? id };
    })
    .sort((x, y) => (x.count === 0 ? -1 : y.count === 0 ? 1 : y.at - x.at));

  const historyBody = (overlay: boolean) => (
    <>
      <div className={cn("flex items-center justify-between px-4", overlay ? "pt-4 pb-2" : "h-[76px] shrink-0 border-b border-line")}>
        <p className="font-display text-[17px] font-semibold">Chats</p>
        <button onClick={() => { newChat(); setHistoryOpen(false); }} className="press flex h-8 items-center gap-1.5 rounded-full bg-btn px-3 text-[12.5px] font-semibold text-white">
          <SquarePen size={13} /> New
        </button>
      </div>
      <p className={cn("px-4 pb-2 text-[12px] text-ink-soft", !overlay && "pt-3")}>Every chat shares the same memory.</p>
      <ul className="flex-1 space-y-1 overflow-y-auto px-2 pb-2">
        {threads.map((t) => {
          const on = t.id === active;
          if (renaming === t.id)
            return (
              <li key={t.id} className="px-1 py-1">
                <input
                  autoFocus
                  value={renameVal}
                  onChange={(e) => setRenameVal(e.target.value)}
                  onBlur={async () => {
                    if (renameVal.trim()) await renameChat(t.id, renameVal);
                    setRenaming(null);
                  }}
                  onKeyDown={async (e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      if (renameVal.trim()) await renameChat(t.id, renameVal);
                      setRenaming(null);
                    }
                    if (e.key === "Escape") setRenaming(null);
                  }}
                  className="h-10 w-full rounded-[12px] bg-white px-3 text-[14px] font-medium ring-1 ring-ink/15"
                  aria-label="Chat name"
                />
              </li>
            );
          return (
            <li key={t.id} className="group/row relative">
              <button
                onClick={async () => {
                  if (!on) await openChat(t.id);
                  setHistoryOpen(false);
                  focusInput();
                }}
                aria-current={on ? "true" : undefined}
                className={cn("flex w-full flex-col items-start rounded-[14px] py-2.5 pr-10 pl-3 text-left transition-colors soft-focus", on ? "bg-[#e5f2ff]" : "hover:bg-bg-soft")}
              >
                <span className="w-full truncate text-[14px] font-medium">{t.title}</span>
                <span className="text-[12px] text-ink-soft">{t.count ? `${relDay(t.at)} · ${t.count} message${t.count === 1 ? "" : "s"}` : "Start typing below"}</span>
              </button>
              {t.count > 0 && (
                <button
                  aria-label={`Options for ${t.title}`}
                  onClick={() => setMenuFor(menuFor === t.id ? null : t.id)}
                  className={cn(
                    "press absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-ink-soft transition-opacity hover:bg-white",
                    menuFor === t.id ? "opacity-100" : "opacity-0 group-hover/row:opacity-100 focus:opacity-100 [@media(hover:none)]:opacity-100",
                  )}
                >
                  <MoreHorizontal size={16} />
                </button>
              )}
              <AnimatePresence>
                {menuFor === t.id && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: -4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.14 }}
                    style={{ transformOrigin: "top right" }}
                    className="absolute top-[calc(100%-6px)] right-2 z-10 w-40 rounded-[14px] border border-line bg-white p-1 shadow-[0_12px_30px_-12px_rgba(0,0,0,0.3)]"
                  >
                    <button
                      onClick={() => {
                        setMenuFor(null);
                        setRenameVal(t.title);
                        setRenaming(t.id);
                      }}
                      className="flex w-full items-center gap-2 rounded-[10px] px-2.5 py-2 text-left text-[13.5px] hover:bg-bg-soft"
                    >
                      <Pencil size={14} /> Rename
                    </button>
                    <button
                      onClick={async () => {
                        setMenuFor(null);
                        if (confirm(`Delete "${t.title}"? Kin keeps the memories it learned from it.`)) await deleteChat(t.id);
                      }}
                      className="flex w-full items-center gap-2 rounded-[10px] px-2.5 py-2 text-left text-[13.5px] text-orange-ink hover:bg-[#fff1e6]"
                    >
                      <Trash2 size={14} /> Delete chat
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ul>
    </>
  );
  
  // chips are stored on Kin's reply; show them under the user message that produced them
  const rows = messages.map((m, i) => {
    const next = messages[i + 1];
    const chips = m.role === "user" && next?.role === "kin" ? next.chips : undefined;
    const prev = messages[i - 1];
    const showDay = !prev || relDay(prev.at) !== relDay(m.at);
    return { m, chips, showDay };
  });

  return (
    <div className="relative flex h-full">
      {/* docked history on wide screens */}
      <aside className="hidden w-[280px] shrink-0 flex-col border-r border-line bg-[#FCFBFA] @5xl:flex" aria-label="Chat history">
        {historyBody(false)}
      </aside>
      <div className="relative flex min-w-0 flex-1 flex-col">
      <header className="flex h-[76px] shrink-0 items-center gap-3 border-b border-line px-4 @5xl:px-6">
        <div className="-my-2 -ml-1 h-[64px] w-[54px] shrink-0">
          <Kin size={54} mood={busy ? "thinking" : mood} followPointer listen playful />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-[20px] leading-tight font-semibold tracking-[-0.02em]">Kin</h1>
          <p className="truncate text-[12.5px] text-ink-soft">{status || "…"}</p>
        </div>
        <button
          onClick={() => setHistoryOpen((o) => !o)}
          className={cn("press flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors @5xl:hidden", historyOpen ? "bg-btn text-white" : "bg-btn-soft")}
          aria-label="Chat history"
          aria-expanded={historyOpen}
        >
          <History size={16} />
        </button>
        <button
          onClick={newChat}
          disabled={!!busy || messages.length === 0}
          className="press flex h-9 min-w-9 shrink-0 items-center justify-center gap-1.5 rounded-full bg-btn-soft px-2.5 text-[13.5px] font-semibold disabled:opacity-40 @md:px-3"
          aria-label="Start a new chat (Kin keeps its memories)"
        >
          <SquarePen size={15} /> <span className="hidden @md:inline">New chat</span>
        </button>
      </header>

      <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-[max(16px,calc((100%-840px)/2))] py-5" aria-live="polite" aria-label="Conversation">
        {loaded && messages.length === 0 && !busy && (
          <div className="flex flex-col items-center py-6 text-center">
            <Kin size={110} mood="happy" action="wave" />
            <p className="mt-2 font-display text-[20px] font-semibold">{earlier ? "Fresh chat, same Kin." : "Tell me anything."}</p>
            <p className="mt-1 max-w-[290px] text-[14px] text-ink-soft">
              {earlier
                ? `I still remember ${memoryCount} thing${memoryCount === 1 ? "" : "s"} you've told me. Ask me anything, or tell me what's new.`
                : "A reading, a meal, a dose, how you feel. I'll log it and remember what matters."}
            </p>
          </div>
        )}
        {rows.map(({ m, chips, showDay }) => (
          <div key={m.id}>
            {showDay && <p className="my-2 text-center text-[12px] font-medium text-ink-soft">{relDay(m.at)}</p>}
            <Bubble fresh={m.at > openedAt - 2000 && !(m.role === "kin" && m.steps?.length)}
              m={m}
              busy={!!busy}
              onEdit={async (x, text) => {
                const history = await rewindTo(x);
                send(text, history);
              }}
            />
            {chips && chips.length > 0 && (
              <motion.div
                className="mt-1.5 flex flex-wrap justify-end gap-1.5"
                initial={m.at > openedAt - 2000 ? { opacity: 0, y: 6 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: [0.19, 1, 0.22, 1] }}
              >
                {chips.map((c, i) => (
                  <MemoryChip key={i} kind={c.kind} text={c.text} />
                ))}
              </motion.div>
            )}
          </div>
        ))}
        <AnimatePresence>
          {busy && (
            <motion.div key="busy" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0 } }} className="flex items-end gap-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#e5f2ff]"><KinMark size={17} /></span>
              <div className="max-w-[80%] rounded-[20px] rounded-bl-[6px] bg-bg-soft px-4 py-2.5 text-[15.5px] leading-[1.45]">
                <WorkingSteps steps={(job?.partial as string[] | undefined) ?? []} startedAt={job?.startedAt ?? 0} draft={draft} />
                {job?.safety && <SafetyCard alert={job.safety === "low" ? LOW_ALERT : urgentAlert("")} className="mt-2" />}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <>
      {!busy && suggestions.length > 0 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-[max(16px,calc((100%-840px)/2))] pb-2.5 [mask-image:linear-gradient(90deg,#000_88%,transparent)]" aria-label="Suggestions">
          <AnimatePresence initial={false} mode="popLayout">
            {suggestions.map((sg, i) => (
              <motion.button
                key={sg}
                layout
                initial={{ opacity: 0, scale: 0.9, y: 6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ type: "spring", damping: 24, stiffness: 380, delay: i * 0.03 }}
                onClick={() => {
                  if (isLogSuggestion(sg)) {
                    setText(sg.trim() + " ");
                    inputRef.current?.focus();
                  } else send(sg);
                }}
                className="press h-8 max-w-full shrink-0 truncate rounded-full bg-btn-soft px-3.5 text-[13px] font-medium whitespace-nowrap text-ink hover:bg-[#ebe8e3]"
              >
                {sg.trim()}{isLogSuggestion(sg) ? "…" : ""}
              </motion.button>
            ))}
          </AnimatePresence>
        </div>
      )}
      {attached && (
        <div className="flex items-center gap-3 border-t border-line bg-white px-[max(16px,calc((100%-840px)/2))] pt-3">
          <div className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={attached.thumb} alt="Photo to send" className="h-16 w-16 rounded-[14px] object-cover ring-1 ring-line" />
            <button type="button" onClick={() => setAttached(null)} aria-label="Remove photo" className="press absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-btn text-white">
              <X size={13} strokeWidth={2.5} />
            </button>
          </div>
          <p className="text-[13px] text-ink-soft">Add a note if you like, then send. Kin reads labels, meters, meals, drinks and appointment cards.</p>
        </div>
      )}
      <form
        onDragOver={(e) => {
          if ([...e.dataTransfer.items].some((i) => i.type.startsWith("image/"))) {
            e.preventDefault();
            setDragging(true);
          }
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          attach([...e.dataTransfer.files].find((f) => f.type.startsWith("image/")));
        }}
        className={cn("flex items-end gap-2 bg-white px-[max(16px,calc((100%-840px)/2))] py-3 pb-5 transition-colors @3xl:pb-3", !attached && "border-t border-line", dragging && "bg-[#f2f8ff]")}
        onSubmit={(e) => {
          e.preventDefault();
          send(text);
        }}
      >
        <ChatMenu
          nav={nav}
          disabled={!!busy}
          canNewChat={messages.length > 0}
          onNewChat={newChat}
          onLog={() => setLogging(true)}
          onScan={() => setScanning(true)}
          onAsk={(q) => send(q)}
        />
        <input ref={photoRef} type="file" accept="image/*" className="hidden" onChange={(e) => attach(e.target.files?.[0])} />
        <button
          type="button"
          onClick={() => photoRef.current?.click()}
          disabled={!!busy}
          aria-label="Send a photo"
          title="Send a photo: a label, meter, meal, drink or appointment card"
          className="press flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-bg-soft text-ink-soft hover:text-ink disabled:opacity-40"
        >
          <ImagePlus size={20} />
        </button>
        <label htmlFor="kin-input" className="sr-only">Message Kin</label>
        <textarea
          id="kin-input"
          ref={inputRef}
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onPaste={(e) => {
            const img = [...e.clipboardData.files].find((f) => f.type.startsWith("image/"));
            if (img) {
              e.preventDefault();
              attach(img);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send(text);
            }
          }}
          placeholder={attached ? "Add a note (optional)…" : "Message Kin, or paste a photo…"}
          className="max-h-40 min-h-11 flex-1 resize-none rounded-[22px] [field-sizing:content] bg-bg-soft px-4 py-2.5 text-[16px] leading-[1.4] outline-none ring-1 ring-transparent transition focus:bg-white focus:ring-ink/15"
        />
        <button
          type="submit"
          disabled={(!text.trim() && !attached) || !!busy}
          aria-label="Send"
          className="press flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-btn text-white disabled:opacity-30"
        >
          <ArrowUp size={20} strokeWidth={2.5} />
        </button>
      </form>
      </>
      </div>
      <QuickAdd open={logging} onClose={() => setLogging(false)} />
      <ScanSheet open={scanning} onClose={() => setScanning(false)} />
      {/* history pane (pop-over on narrower screens) */}
      <AnimatePresence>
        {historyOpen && (
          <>
            <motion.button key="hb" aria-label="Close history" className="absolute inset-0 z-30 bg-black/20 @3xl:bg-transparent @5xl:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setHistoryOpen(false)} />
            <motion.aside
              key="hp"
              initial={{ x: -24, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -16, opacity: 0 }}
              transition={{ type: "spring", damping: 30, stiffness: 380 }}
              className="absolute top-[72px] bottom-3 left-3 z-40 flex w-[300px] @5xl:hidden max-w-[calc(100%-24px)] flex-col overflow-hidden rounded-[22px] border border-line bg-white shadow-[0_20px_50px_-20px_rgba(0,0,0,0.35)]"
              aria-label="Chat history"
            >
              {historyBody(true)}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

function Bubble({ m, onEdit, busy, fresh = true }: { m: Message; onEdit: (m: Message, text: string) => void; busy: boolean; fresh?: boolean }) {
  const user = m.role === "user";
  const versions = [...(m.history ?? []), { text: m.text, at: m.at, replies: [] as { text: string; at: number }[] }];
  const [vi, setVi] = useState(versions.length - 1); // which version is shown (last = current)
  const old = vi < versions.length - 1 ? versions[vi] : null;
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(m.text);
  const [copied, setCopied] = useState(false);
  const ta = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (editing) {
      ta.current?.focus();
      ta.current?.setSelectionRange(val.length, val.length);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing]);
  const act = "press flex h-7 w-7 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-bg-soft hover:text-ink";
  return (
    <motion.div
      initial={fresh ? { opacity: 0, y: 10, scale: 0.98 } : false}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.45, ease: [0.19, 1, 0.22, 1] }}
      className={cn("group flex items-start gap-2.5", user && "justify-end")}
    >
      {!user && (
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#e5f2ff]">
          <KinMark size={17} happy={m.proactive} />
        </span>
      )}
      <div className={cn("flex max-w-[80%] flex-col", user && "items-end", editing && "w-full max-w-[600px]")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {m.image && <img src={m.image} alt="Photo you sent" className={cn("mb-1.5 max-h-[220px] max-w-[240px] rounded-[18px] object-cover ring-1 ring-line", user && "rounded-tr-[6px]")} />}
        {editing ? (
          <div className="w-full rounded-[20px] bg-bg-soft p-3 ring-1 ring-ink/10">
            <textarea
              ref={ta}
              value={val}
              rows={Math.min(6, Math.max(2, Math.ceil(val.length / 60)))}
              onChange={(e) => setVal(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") setEditing(false);
                if (e.key === "Enter" && !e.shiftKey && val.trim()) {
                  e.preventDefault();
                  setEditing(false);
                  onEdit(m, val.trim());
                }
              }}
              className="w-full resize-none bg-transparent text-[15.5px] leading-[1.45] outline-none"
              aria-label="Edit message"
            />
            <div className="mt-2 flex justify-end gap-2">
              <button onClick={() => { setEditing(false); setVal(m.text); }} className="press h-8 rounded-full bg-white px-3.5 text-[13px] font-semibold">Cancel</button>
              <button
                disabled={!val.trim() || busy}
                onClick={() => {
                  setEditing(false);
                  onEdit(m, val.trim());
                }}
                className="press h-8 rounded-full bg-btn px-3.5 text-[13px] font-semibold text-white disabled:opacity-40"
              >
                Send
              </button>
            </div>
          </div>
        ) : m.image && !m.text ? null : (
          <div
            className={cn(
              "rounded-[20px] px-4 py-2.5 text-[15.5px] leading-[1.45] whitespace-pre-wrap",
              user ? "rounded-tr-[6px] bg-btn text-white" : "rounded-tl-[6px] bg-bg-soft text-ink",
            )}
          >
            {m.proactive && <span className="mb-0.5 block text-[12px] font-semibold text-blue-ink">Kin spoke first</span>}
            {!user && m.steps && m.steps.length > 1 && <StepsDisclosure steps={m.steps} ms={m.ms} />}
            {user ? (old ? old.text : m.text) : noDashes(m.text)}
          </div>
        )}
        {/* an earlier version: show the reply it got, read-only */}
        {old && (
          <div className="mt-2 w-full max-w-[520px] space-y-1.5 self-end">
            {old.replies.length ? (
              old.replies.map((r, i) => (
                <div key={i} className="rounded-[16px] rounded-tl-[6px] border border-dashed border-line bg-white px-3.5 py-2 text-left text-[14px] leading-[1.45] text-ink-soft">
                  <span className="mb-0.5 block text-[11.5px] font-semibold text-ink-soft">Kin replied</span>
                  {noDashes(r.text)}
                </div>
              ))
            ) : (
              <p className="text-right text-[12px] text-ink-soft">No reply to this version.</p>
            )}
          </div>
        )}
        {!user && m.safety && <SafetyCard alert={m.safety === "low" ? LOW_ALERT : urgentAlert("")} className="mt-2" />}
        {!editing && (
          <div className={cn("mt-1 flex items-center gap-1.5 px-1 text-[11.5px] text-ink-soft", user && "flex-row-reverse")}>
            {!user && m.source && <SourceBadge source={m.source} ms={m.ms} safety={!!m.safety} />}
            <span>{fmtTime(old ? old.at : m.at)}</span>
            {versions.length > 1 && (
              <span className="flex items-center gap-0.5 rounded-full bg-bg-soft px-1 font-medium">
                <button aria-label="Previous version" disabled={vi === 0} onClick={() => setVi(vi - 1)} className="press flex h-6 w-6 items-center justify-center rounded-full disabled:opacity-30">
                  <ChevronLeft size={13} />
                </button>
                <span className="tabular-nums">{vi + 1}/{versions.length}</span>
                <button aria-label="Next version" disabled={vi === versions.length - 1} onClick={() => setVi(vi + 1)} className="press flex h-6 w-6 items-center justify-center rounded-full disabled:opacity-30">
                  <ChevronRight size={13} />
                </button>
              </span>
            )}
            {versions.length > 1 && <span>Edited</span>}
            {/* actions: on hover with a mouse, always visible on touch screens */}
            <span className={cn("flex items-center opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100 [@media(hover:none)]:opacity-100", user && "flex-row-reverse")}>
              <button
                aria-label="Copy message"
                className={act}
                onClick={async () => {
                  await navigator.clipboard?.writeText(user ? (old ? old.text : m.text) : noDashes(m.text));
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1200);
                }}
              >
                {copied ? <Check size={13} /> : <Copy size={13} />}
              </button>
              {user && !old && (
                <button aria-label="Edit message" className={act} disabled={busy} onClick={() => { setVal(m.text); setEditing(true); }}>
                  <Pencil size={13} />
                </button>
              )}
            </span>
          </div>
        )}
      </div>
    </motion.div>
  );
}

/** Kin's working glyph: an eight-ray sparkle that turns and breathes (brand blue). */
function Sparkle({ size = 16 }: { size?: number }) {
  return (
    <motion.svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className="shrink-0 text-blue"
      animate={{ rotate: 360, scale: [1, 0.82, 1] }}
      transition={{ rotate: { duration: 2.4, repeat: Infinity, ease: "linear" }, scale: { duration: 1.2, repeat: Infinity, ease: "easeInOut" } }}
      aria-hidden
    >
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} x={11} y={2} width={2} height={8} rx={1} fill="currentColor" opacity={i % 2 ? 0.55 : 1} transform={`rotate(${i * 45} 12 12)`} />
      ))}
    </motion.svg>
  );
}

const WORKING = ["Thinking it over", "Connecting the dots", "Checking your patterns", "Counting the carbs", "Looking back at your week", "Choosing the right words", "Weighing what matters today", "Putting it together"];
const STEP_MS = 520;

/** Live "what Kin is doing" list while a reply is on its way. Steps are revealed at a steady
 *  rhythm (never a burst of instant checks); the long writing step rotates through working words. */
function WorkingSteps({ steps, startedAt, draft }: { steps: string[]; startedAt: number; draft?: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, []);
  const all = steps.length ? steps : ["Reading your message"];
  const elapsed = Math.max(0, now - startedAt);
  const shown = Math.min(all.length, 1 + Math.floor(elapsed / STEP_MS));
  const caughtUp = shown >= all.length;
  const writing = caughtUp && /writing/i.test(all[all.length - 1]);
  const word = WORKING[Math.floor(elapsed / 2400) % WORKING.length];
  const secs = Math.floor(elapsed / 1000);

  // once the reply streams (and the steps have played out) they fold into one line above it,
  // and the text types itself out at a steady pace, catching up on long replies
  if (draft && caughtUp)
    return (
      <>
        <p className="mb-1.5 flex items-center gap-1.5 text-[12px] text-ink-soft">
          <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-green text-white"><Check size={9} strokeWidth={3.5} /></span>
          {all.length} steps · {secs}s
        </p>
        <Typewriter text={draft} />
      </>
    );

  return (
    <div className="min-w-[230px] space-y-1.5 py-0.5" role="status" aria-live="polite">
      {all.slice(0, shown).map((st, i) => {
        const current = i === shown - 1 && !(caughtUp && !writing && draft);
        const label = current && writing ? word : st;
        return (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.19, 1, 0.22, 1] }}
            className={cn("flex items-center gap-2 text-[14px]", current ? "text-ink" : "text-ink-soft")}
          >
            {current ? (
              <span className="flex h-4 w-4 items-center justify-center"><Sparkle /></span>
            ) : (
              <motion.span initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: "spring", damping: 14, stiffness: 400 }} className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-green text-white">
                <Check size={10} strokeWidth={3.5} />
              </motion.span>
            )}
            <span className="relative h-[20px] overflow-hidden">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={label}
                  initial={{ y: 14, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -14, opacity: 0 }}
                  transition={{ duration: 0.4, ease: [0.19, 1, 0.22, 1] }}
                  className={cn("block whitespace-nowrap", current && "shimmer")}
                >
                  {label}{current ? "…" : ""}
                </motion.span>
              </AnimatePresence>
            </span>
          </motion.div>
        );
      })}
      {secs >= 4 && <p className="pl-6 text-[11.5px] text-ink-soft tabular-nums">{secs}s</p>}
    </div>
  );
}

/** Reveals streamed text a few characters at a time (about 90 per second, faster when far behind),
 *  with a soft caret while it types. Reports progress so the turn saves only after it finishes. */
function Typewriter({ text }: { text: string }) {
  const [n, setN] = useState(0);
  const target = useRef(text);
  useEffect(() => {
    target.current = text;
  }, [text]);
  useEffect(() => {
    typed.mounted = true;
    typed.len = 0;
    const id = setInterval(() => {
      setN((cur) => {
        const left = target.current.length - cur;
        if (left <= 0) return cur;
        const next = Math.min(target.current.length, cur + Math.max(3, Math.ceil(left / 18)));
        typed.len = next;
        return next;
      });
    }, 33);
    return () => {
      clearInterval(id);
      typed.mounted = false;
    };
  }, []);
  const done = n >= text.length;
  return (
    <span className="whitespace-pre-wrap">
      {noDashes(text.slice(0, n))}
      {!done && <span className="ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[3px] animate-pulse rounded-full bg-blue" />}
    </span>
  );
}

/** Under a saved reply: what Kin did to get there, folded away until you open it. */
function StepsDisclosure({ steps, ms }: { steps: string[]; ms?: number }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mb-1.5">
      <button onClick={() => setOpen(!open)} className="flex items-center gap-1.5 text-[12px] text-ink-soft transition-colors hover:text-ink" aria-expanded={open}>
        <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-green text-white"><Check size={9} strokeWidth={3.5} /></span>
        {steps.length} steps{ms ? ` · ${(ms / 1000).toFixed(ms < 10_000 ? 1 : 0)}s` : ""}
        <ChevronRight size={12} className={cn("transition-transform", open && "rotate-90")} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: [0.19, 1, 0.22, 1] }} className="overflow-hidden">
            {steps.map((st, i) => (
              <li key={i} className="flex items-center gap-2 pt-1.5 pl-0.5 text-[12.5px] text-ink-soft">
                <span className="h-1 w-1 rounded-full bg-ink-soft/60" /> {st}
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
