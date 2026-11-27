import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { AnimatePresence, motion } from "motion/react";
import { Check, List, Network, Pencil, Pin, PinOff, Plus, Trash2, X } from "lucide-react";
import { db } from "@/lib/db";
import { upsertMemory } from "@/lib/memory";
import type { Memory as Mem, MemoryCategory } from "@/lib/types";
import { relDay } from "@/lib/time";
import { Button } from "@/components/ui/Button";
import { Chip, type ChipTone } from "@/components/ui/Chip";
import { Input, Select } from "@/components/ui/Field";
import { ScreenHeader } from "../ScreenHeader";
import { EmptyState } from "../EmptyState";
import { MemoryGraph } from "../MemoryGraph";
import { cn } from "@/lib/cn";

const CATS: { id: MemoryCategory; label: string; tone: ChipTone }[] = [
  { id: "health", label: "Health", tone: "orange" },
  { id: "routine", label: "Routines", tone: "green" },
  { id: "food", label: "Food", tone: "amber" },
  { id: "medication", label: "Medication", tone: "purple" },
  { id: "preference", label: "Preferences", tone: "blue" },
  { id: "goal", label: "Goals", tone: "green" },
  { id: "people", label: "People", tone: "purple" },
  { id: "other", label: "Other", tone: "neutral" },
];

export function Memory({ onBack }: { onBack: () => void }) {
  const mems = useLiveQuery(() => db.memories.toArray(), [], [] as Mem[]);
  const meds = useLiveQuery(() => db.meds.filter((m) => m.active).toArray(), [], []);
  const appts = useLiveQuery(() => db.appointments.where("at").above(Date.now()).sortBy("at"), [], []);
  const [view, setView] = useState<"graph" | "list">("graph");
  const [editing, setEditing] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const [adding, setAdding] = useState(false);
  const [newText, setNewText] = useState("");
  const [newCat, setNewCat] = useState<MemoryCategory>("routine");

  return (
    <div className="pb-10">
      <ScreenHeader title="What Kin remembers" onBack={onBack} right={<Button size="sm" icon={<Plus size={16} />} onClick={() => { setAdding(true); setView("list"); }}>Add</Button>} />
      <p className="-mt-1 mb-4 px-5 text-[14px] text-ink-soft">Stored only on this device. Edit or delete anything; deleted memories stop influencing Kin right away.</p>
      {mems.length > 0 && (
        <div className="mb-4 px-4">
          <div role="tablist" aria-label="Memory view" className="relative inline-grid grid-cols-2 rounded-full bg-btn-soft p-1">
            {(["graph", "list"] as const).map((v) => (
              <button
                key={v}
                role="tab"
                aria-selected={view === v}
                onClick={() => setView(v)}
                className={cn("relative z-10 flex h-8 items-center justify-center gap-1.5 rounded-full px-4 text-[13.5px] font-semibold transition-colors", view === v ? "text-white" : "text-ink-soft")}
              >
                {view === v && <motion.span layoutId="mem-view" className="absolute inset-0 -z-10 rounded-full bg-btn" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
                {v === "graph" ? <Network size={14} /> : <List size={14} />}
                {v === "graph" ? "Second brain" : "List"}
              </button>
            ))}
          </div>
        </div>
      )}
      {view === "graph" && mems.length > 0 && (
        <div className="mb-5 px-4">
          <MemoryGraph mems={mems} meds={meds} appts={appts} />
          <p className="mt-2 px-1 text-[12.5px] text-ink-soft">Tap a memory to see what it connects to. Tap a category to focus it.</p>
        </div>
      )}
      <div className={cn("space-y-5 px-4", view === "graph" && mems.length > 0 && "hidden")}>
        <AnimatePresence>
          {adding && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
              <div className="space-y-2 rounded-[22px] bg-bg-soft p-4">
                <Input aria-label="New memory" value={newText} onChange={(e) => setNewText(e.target.value)} placeholder="e.g. Coffee without sugar in the morning" className="bg-white" />
                <div className="flex gap-2">
                  <Select aria-label="Category" value={newCat} onChange={(e) => setNewCat(e.target.value as MemoryCategory)} className="bg-white">
                    {CATS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                  </Select>
                  <Button
                    disabled={!newText.trim()}
                    onClick={async () => {
                      await upsertMemory(newText.trim(), newCat, "manual");
                      setNewText("");
                      setAdding(false);
                    }}
                  >
                    Save
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        {mems.length === 0 && <EmptyState mood="thinking" title="Nothing yet" body="Tell Kin about your routines, foods and preferences in chat. Kin will remember the useful bits." />}
        {CATS.map((cat) => {
          const items = mems.filter((m) => m.category === cat.id).sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt);
          if (!items.length) return null;
          return (
            <section key={cat.id}>
              <div className="mb-2 px-1"><Chip tone={cat.tone} className="h-7 text-[12.5px]">{cat.label}</Chip></div>
              <ul className="space-y-2">
                <AnimatePresence initial={false}>
                  {items.map((m) => (
                    <motion.li key={m.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: -30 }} className={cn("rounded-[20px] px-4 py-3", m.pinned ? "bg-[#fff6e5]" : "bg-bg-soft")}>
                      {editing === m.id ? (
                        <div className="flex items-center gap-2">
                          <Input aria-label="Edit memory" value={draft} onChange={(e) => setDraft(e.target.value)} className="h-10 bg-white" autoFocus />
                          <button aria-label="Save" className="press flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-btn text-white" onClick={async () => { await db.memories.update(m.id!, { text: draft.trim() || m.text, updatedAt: Date.now() }); setEditing(null); }}><Check size={16} /></button>
                          <button aria-label="Cancel" className="press flex h-9 w-9 shrink-0 items-center justify-center rounded-full" onClick={() => setEditing(null)}><X size={16} /></button>
                        </div>
                      ) : (
                        <div className="flex items-start gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="text-[15px]">{m.text}</p>
                            <p className="mt-0.5 text-[12px] text-ink-soft">
                              {m.pinned ? "Pinned · " : ""}Updated {/^(Today|Yesterday|Tomorrow)$/.test(relDay(m.updatedAt)) ? relDay(m.updatedAt).toLowerCase() : relDay(m.updatedAt)} · used {m.uses}× · from {m.source}
                            </p>
                          </div>
                          <button aria-label={m.pinned ? "Unpin" : "Pin"} onClick={() => db.memories.update(m.id!, { pinned: !m.pinned })} className="press flex h-8 w-8 items-center justify-center rounded-full hover:bg-white">{m.pinned ? <PinOff size={15} /> : <Pin size={15} />}</button>
                          <button aria-label="Edit" onClick={() => { setEditing(m.id!); setDraft(m.text); }} className="press flex h-8 w-8 items-center justify-center rounded-full hover:bg-white"><Pencil size={15} /></button>
                          <button aria-label="Delete" onClick={() => db.memories.delete(m.id!)} className="press flex h-8 w-8 items-center justify-center rounded-full text-orange-ink hover:bg-white"><Trash2 size={15} /></button>
                        </div>
                      )}
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
