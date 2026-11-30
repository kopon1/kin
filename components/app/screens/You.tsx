import { useEffect, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Bell, Brain, ChevronRight, Cpu, Download, FileText, HeartPulse, ListChecks, Lock, RotateCcw, Upload, UserRound, Sparkles } from "lucide-react";
import { db, exportAll, importAll, patchSettings, resetAll } from "@/lib/db";
import { seedDemo, DEMOS } from "@/lib/demo";
import { aiAvailability, deviceHint, firebaseConfigured, initializeDeviceModel, isBrave } from "@/lib/ai";
import { suggestReminders } from "@/lib/reminders";
import { useProfile, useSettings } from "@/lib/hooks";
import type { AIMode, Profile, Reminder } from "@/lib/types";
import { fromMgdl, toMgdl, unitLabel } from "@/lib/units";
import { fmtHHMM } from "@/lib/time";
import { NOT_MEDICAL_ADVICE } from "@/lib/safety";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Field, Input } from "@/components/ui/Field";
import { IconCircle } from "@/components/ui/IconCircle";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { DemoAvatar, hasDemoFace, InitialAvatar } from "@/components/art/Avatar";
import { startTour } from "../Tour";
import { ScreenHeader } from "../ScreenHeader";
import { Sheet } from "../Sheet";
import type { Nav } from "../nav";
import { cn } from "@/lib/cn";

function Row({ icon, title, sub, onClick, right }: { icon: React.ReactNode; title: string; sub?: string; onClick?: () => void; right?: React.ReactNode }) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag onClick={onClick} className={cn("flex w-full items-center gap-3 px-4 py-3 text-left", onClick && "press hover:bg-white")}>
      {icon}
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-medium">{title}</p>
        {sub && <p className="text-[12.5px] text-ink-soft">{sub}</p>}
      </div>
      {right ?? (onClick && <ChevronRight size={18} className="text-ink-soft" />)}
    </Tag>
  );
}
function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 px-1 text-[13px] font-semibold text-ink-soft">{title}</h2>
      <div className="divide-y divide-line overflow-hidden rounded-[24px] bg-bg-soft">{children}</div>
    </section>
  );
}

export function You({ nav, onReset }: { nav: Nav; onReset: () => void }) {
  const profile = useProfile();
  const settings = useSettings();
  const reminders = useLiveQuery(() => db.reminders.toArray(), [], [] as Reminder[]);
  const memCount = useLiveQuery(() => db.memories.count(), [], 0);
  const [avail, setAvail] = useState<Awaited<ReturnType<typeof aiAvailability>> | null>(null);
  const [dl, setDl] = useState<number | null>(null);
  const [aiMsg, setAiMsg] = useState("");
  const [editProfile, setEditProfile] = useState(false);
  // opened from the avatar menu's "Edit profile": wait one frame so the sheet layer exists
  const [wantEdit] = useState(() => typeof sessionStorage !== "undefined" && sessionStorage.getItem("kin-edit-profile") === "1");
  useEffect(() => {
    if (!wantEdit) return;
    sessionStorage.removeItem("kin-edit-profile");
    const t = requestAnimationFrame(() => setEditProfile(true));
    return () => cancelAnimationFrame(t);
  }, [wantEdit]);
  const [suggestions, setSuggestions] = useState<Omit<Reminder, "id">[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    aiAvailability().then(setAvail);
    suggestReminders().then(setSuggestions);
  }, [reminders.length]);

  if (!profile) return null;
  const units = profile.units;

  return (
    <div className="pb-10">
      <ScreenHeader title="You" />
      <div className="space-y-5 px-4">
        <button onClick={() => setEditProfile(true)} className="press flex w-full items-center gap-4 rounded-[28px] bg-bg-soft p-4 text-left">
          {profile.isDemo && hasDemoFace(profile.name) ? <DemoAvatar name={profile.name} size={56} /> : <InitialAvatar name={profile.name} size={56} />}
          <div className="flex-1">
            <p className="font-display text-[20px] font-semibold">{profile.name}</p>
            <p className="text-[13px] text-ink-soft">
              {profile.diabetesType.replace("type", "Type ")} · {unitLabel(units)} · target {fromMgdl(profile.targetLow, units)} to {fromMgdl(profile.targetHigh, units)}
            </p>
          </div>
          <ChevronRight size={18} className="text-ink-soft" />
        </button>

        <Group title="KIN">
          <Row icon={<IconCircle tone="purple" size={34}><Brain size={16} /></IconCircle>} title="What Kin remembers" sub={`${memCount} memories · edit, pin, delete`} onClick={() => nav.open({ name: "memory" })} />
          <Row icon={<IconCircle tone="green" size={34}><HeartPulse size={16} /></IconCircle>} title="Daily check-in" sub="Mood, energy, stress, sleep, journal" onClick={() => nav.open({ name: "checkin" })} />
          <Row icon={<IconCircle tone="blue" size={34}><ListChecks size={16} /></IconCircle>} title="Health log" sub="Everything you've logged" onClick={() => nav.open({ name: "log" })} />
          <Row icon={<IconCircle tone="butter" size={34}><FileText size={16} /></IconCircle>} title="Doctor summary" sub="One page for your next visit" onClick={() => nav.open({ name: "summary" })} />
        </Group>

        <section>
          <h2 className="mb-2 px-1 text-[13px] font-semibold text-ink-soft">AI</h2>
          <div className="space-y-4 rounded-[24px] bg-bg-soft p-4">
            <div>
              <p className="mb-2 text-[15px] font-medium">AI mode</p>
              <div className="grid grid-cols-3 gap-1 rounded-full bg-white p-1" role="radiogroup" aria-label="AI mode">
                {([["auto", "Auto"], ["device", "On-device"], ["cloud", "Cloud first"]] as [AIMode, string][]).map(([v, l]) => (
                  <button key={v} role="radio" aria-checked={settings.aiMode === v} onClick={() => patchSettings({ aiMode: v })} className={cn("press h-9 rounded-full text-[13.5px] font-semibold", settings.aiMode === v ? "bg-btn text-white" : "text-ink-soft")}>
                    {l}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[12.5px] text-ink-soft">
                {settings.aiMode === "auto" ? "Prefers Gemini Nano on your device and uses the cloud only if needed." : settings.aiMode === "device" ? "Never leaves your device. Falls back to offline rules if Nano isn't ready." : "Uses cloud Gemini first, for the richest answers."}
              </p>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-[18px] bg-white p-3">
              <div className="flex items-center gap-3">
                <IconCircle tone="green" size={34}><Cpu size={16} /></IconCircle>
                <div>
                  <p className="text-[14.5px] font-medium">On-device AI</p>
                  <p className="text-[12.5px] text-ink-soft">
                    {dl != null ? `Downloading Gemini Nano… ${Math.round(dl * 100)}% (keep this tab open)` : avail?.device === "available" ? "Ready · Gemini Nano" : avail?.device === "downloadable" ? "Ready to download" : avail?.device === "downloading" ? "Downloading…" : avail?.device === "unavailable" ? (isBrave() ? "Not available in Brave · open Kin in Chrome" : "Unavailable: needs ~22 GB free disk") : "Needs Chrome 139+ with the Prompt API flag"}
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                disabled={avail?.device === "available" || dl != null}
                onClick={async () => {
                  setAiMsg("");
                  setDl(0);
                  try {
                    const s = await initializeDeviceModel((p) => setDl(p));
                    setAiMsg(s === "available" ? "On-device AI is on." : s === "unavailable" ? deviceHint() : s === "unsupported" ? (isBrave() ? deviceHint() : "This browser has no Prompt API. Use Chrome 139+ with the flag on.") : `Status: ${s}`);
                  } catch (e) {
                    setAiMsg("Couldn't start the model: " + (e as Error).message);
                  }
                  setDl(null);
                  setAvail(await aiAvailability());
                }}
              >
                {avail?.device === "available" ? "On" : dl != null ? `${Math.round(dl * 100)}%` : "Turn on"}
              </Button>
            </div>
            {dl != null && <div className="h-2 overflow-hidden rounded-full bg-line"><div className="h-full bg-green transition-all" style={{ width: `${Math.max(3, dl * 100)}%` }} /></div>}
            {aiMsg && <p className="text-[12.5px] text-ink-soft">{aiMsg}</p>}
            <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-ink-soft">
              <span>Cloud: {firebaseConfigured ? `${avail?.cloudModel} / ${avail?.deepModel}` : "not configured (see README)"}</span>
              {settings.lastInference && (
                <span className="flex items-center gap-1">· last reply <SourceBadge source={settings.lastInference.source} ms={settings.lastInference.ms} /></span>
              )}
            </div>
          </div>
        </section>

        <section>
          <h2 className="mb-2 px-1 text-[13px] font-semibold text-ink-soft">REMINDERS</h2>
          <div className="space-y-3 rounded-[24px] bg-bg-soft p-4">
            <div className="flex items-center justify-between">
              <p className="text-[15px] font-medium">Style</p>
              <div className="flex gap-1.5">
                {(["short", "detailed"] as const).map((s) => <Chip key={s} selected={profile.reminderStyle === s} onClick={() => db.profile.update("me", { reminderStyle: s })} className="capitalize">{s}</Chip>)}
              </div>
            </div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2"><Bell size={16} /><div><p className="text-[15px] font-medium">Browser notifications</p><p className="text-[12px] text-ink-soft">Optional. Reminders always show inside Kin (the bell on Home).</p></div></div>
              <Button
                size="sm"
                variant={settings.notifications ? "soft" : "primary"}
                onClick={async () => {
                  if (settings.notifications) return patchSettings({ notifications: false });
                  if (typeof Notification === "undefined") return alert("Notifications aren't supported in this browser.");
                  const p = await Notification.requestPermission();
                  await patchSettings({ notifications: p === "granted" });
                }}
              >
                {settings.notifications ? "On" : "Turn on"}
              </Button>
            </div>
            <p className="text-[12.5px] text-ink-soft">Quiet hours {fmtHHMM(profile.bedTime)} to {fmtHHMM(profile.wakeTime)}. Kin skips reminders for anything you&apos;ve already logged.</p>
            <ul className="divide-y divide-line rounded-[18px] bg-white">
              {reminders.map((r) => (
                <li key={r.id} className="flex items-center justify-between px-3 py-2.5 text-[14px]">
                  <span>{r.title} <span className="text-ink-soft">· {fmtHHMM(r.time)}</span>{r.suggested && <span className="ml-1 text-[11px] text-purple-ink">learned</span>}</span>
                  <label className="relative inline-flex cursor-pointer items-center">
                    <input type="checkbox" className="peer sr-only" checked={r.enabled} onChange={(e) => db.reminders.update(r.id!, { enabled: e.target.checked })} aria-label={`${r.title} ${r.time}`} />
                    <span className="h-6 w-10 rounded-full bg-line transition peer-checked:bg-green" />
                    <span className="absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-4" />
                  </label>
                </li>
              ))}
            </ul>
            {suggestions.length > 0 && (
              <div className="space-y-2">
                <p className="text-[13px] font-semibold text-purple-ink">Kin noticed</p>
                {suggestions.map((s, i) => (
                  <div key={i} className="flex items-center gap-3 rounded-[18px] bg-[#f0eafd] p-3">
                    <div className="flex-1">
                      <p className="text-[14px] font-medium">{s.title} at {fmtHHMM(s.time)}?</p>
                      <p className="text-[12.5px] text-ink-soft">{s.reason}</p>
                    </div>
                    <Button size="sm" onClick={() => db.reminders.add(s as Reminder)}>Add</Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <Group title="HELP">
          <Row
            icon={<IconCircle tone="blue" size={34}><Sparkles size={16} /></IconCircle>}
            title="Replay the tour"
            sub="Kin shows you around the dashboard"
            onClick={() => {
              nav.setTab("home");
              setTimeout(startTour, 450);
            }}
          />
          <Row
            icon={<IconCircle tone="green" size={34}><RotateCcw size={16} /></IconCircle>}
            title="Replay onboarding"
            sub="See the welcome screens again. Nothing you saved changes."
            onClick={() => window.dispatchEvent(new Event("kin:replay-onboarding"))}
          />
        </Group>

        <Group title="YOUR DATA">
          <Row
            icon={<IconCircle tone="soft" size={34}><Download size={16} /></IconCircle>}
            title="Export all data"
            sub="Download everything as JSON"
            onClick={async () => {
              const data = await exportAll();
              const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
              const a = document.createElement("a");
              a.href = url;
              a.download = `kin-export-${new Date().toISOString().slice(0, 10)}.json`;
              a.click();
              URL.revokeObjectURL(url);
            }}
          />
          <Row icon={<IconCircle tone="soft" size={34}><Upload size={16} /></IconCircle>} title="Import data" sub="Replace with a Kin export" onClick={() => fileRef.current?.click()} />
          {DEMOS.map((p) => (
            <Row
              key={p.id}
              icon={<IconCircle tone={p.id === "daniel" ? "orange" : p.id === "rosa" ? "green" : "soft"} size={34}><UserRound size={16} /></IconCircle>}
              title={`Sample patient: ${p.name} · ${p.tag}`}
              sub={p.blurb}
              onClick={async () => {
                if (confirm(`Load ${p.name}'s month of sample data? This replaces what Kin has on this device.`)) await seedDemo(p.id);
              }}
            />
          ))}
          <Row
            icon={<IconCircle tone="orange" size={34}><RotateCcw size={16} /></IconCircle>}
            title="Reset all data"
            sub="Delete everything Kin stored on this device"
            onClick={async () => {
              if (confirm("Delete everything Kin has stored on this device? This can't be undone.")) {
                await resetAll();
                onReset();
              }
            }}
          />
        </Group>
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try {
              await importAll(JSON.parse(await f.text()));
              alert("Imported.");
            } catch (err) {
              alert((err as Error).message);
            }
            e.target.value = "";
          }}
        />

        <div className="rounded-[24px] p-4 ring-1 ring-line">
          <p className="flex items-center gap-2 font-medium"><Lock size={16} /> Privacy</p>
          <p className="mt-1 text-[13.5px] text-ink-soft">
            Everything stays in this browser (IndexedDB). With on-device AI, conversations never leave your computer. The cloud is used only when on-device isn&apos;t available, or when you ask for a doctor summary.
          </p>
          <p className="mt-3 text-[12.5px] text-ink-soft">{NOT_MEDICAL_ADVICE}</p>
        </div>
      </div>
      <ProfileEditor key={editProfile ? "open" : "closed"} open={editProfile} profile={profile} onClose={() => setEditProfile(false)} />
    </div>
  );
}

function ProfileEditor({ open, profile, onClose }: { open: boolean; profile: Profile; onClose: () => void }) {
  const [p, setP] = useState(profile);
  const [low, setLow] = useState(fromMgdl(profile.targetLow, profile.units));
  const [high, setHigh] = useState(fromMgdl(profile.targetHigh, profile.units));
  return (
    <Sheet open={open} onClose={onClose} title="Profile">
      <div className="space-y-4">
        <Field label="Name">{(id) => <Input id={id} value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} />}</Field>
        <div className="flex gap-2">
          {(["mgdl", "mmol"] as const).map((u) => (
            <Chip
              key={u}
              selected={p.units === u}
              onClick={() => {
                if (u === p.units) return;
                setLow(fromMgdl(toMgdl(low, p.units), u));
                setHigh(fromMgdl(toMgdl(high, p.units), u));
                setP({ ...p, units: u });
              }}
            >
              {unitLabel(u)}
            </Chip>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Target low">{(id) => <Input id={id} type="number" value={low} onChange={(e) => setLow(Number(e.target.value))} />}</Field>
          <Field label="Target high">{(id) => <Input id={id} type="number" value={high} onChange={(e) => setHigh(Number(e.target.value))} />}</Field>
          <Field label="Wake up">{(id) => <Input id={id} type="time" value={p.wakeTime} onChange={(e) => setP({ ...p, wakeTime: e.target.value })} />}</Field>
          <Field label="Bedtime">{(id) => <Input id={id} type="time" value={p.bedTime} onChange={(e) => setP({ ...p, bedTime: e.target.value })} />}</Field>
          <Field label="Water goal (ml)">{(id) => <Input id={id} type="number" value={p.waterGoalMl} onChange={(e) => setP({ ...p, waterGoalMl: Number(e.target.value) || 2000 })} />}</Field>
        </div>
        <Button
          className="w-full"
          onClick={async () => {
            await db.profile.put({ ...p, targetLow: toMgdl(low, p.units), targetHigh: toMgdl(high, p.units) });
            onClose();
          }}
        >
          Save
        </Button>
      </div>
    </Sheet>
  );
}
