"use client";
import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, getSettings } from "@/lib/db";
import { aiAvailability, initializeDeviceModel } from "@/lib/ai";
import { buildContext } from "@/lib/context";
import { regexExtract } from "@/lib/extract";
import { seedDemo, DEMOS } from "@/lib/demo";
import { dueNudges, suggestReminders } from "@/lib/reminders";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { KinLogo } from "@/components/kin/KinMark";

export default function Debug() {
  const [avail, setAvail] = useState<Awaited<ReturnType<typeof aiAvailability>> | null>(null);
  const [ctx, setCtx] = useState("");
  const [q, setQ] = useState("I had oatmeal, glucose 142 after breakfast, took my metformin. I usually walk after dinner.");
  const [ex, setEx] = useState("");
  const [extra, setExtra] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const settings = useLiveQuery(() => getSettings(), []);
  const counts = useLiveQuery(async () => {
    const t = ["logs", "memories", "messages", "checkins", "appointments", "nudges", "reports"] as const;
    return Object.fromEntries(await Promise.all(t.map(async (n) => [n, await db.table(n).count()])));
  }, []);
  const memories = useLiveQuery(() => db.memories.toArray(), []);

  useEffect(() => {
    aiAvailability().then(setAvail);
  }, []);

  return (
    <main className="mx-auto max-w-[900px] space-y-6 px-6 py-12">
      <KinLogo />
      <h1 className="text-h2">Debug</h1>
      <Card className="space-y-2 p-6 text-[15px]">
        <p><b>Firebase configured:</b> {String(avail?.firebaseConfigured)}</p>
        <p><b>On-device (Gemini Nano):</b> {avail?.device ?? "…"}</p>
        <p><b>Online:</b> {String(avail?.online)}</p>
        <p><b>Cloud models:</b> {avail?.cloudModel} / {avail?.deepModel} <span className="text-ink-soft">({avail?.modelSource === "remote_config" ? "from Remote Config" : "built-in defaults"})</span></p>
        <p><b>AI mode:</b> {settings?.aiMode}</p>
        <p className="flex items-center gap-2">
          <b>Last inference:</b>{" "}
          {settings?.lastInference ? (
            <>
              <SourceBadge source={settings.lastInference.source} ms={settings.lastInference.ms} /> {settings.lastInference.kind} ·{" "}
              {new Date(settings.lastInference.at).toLocaleTimeString()}
            </>
          ) : (
            "none yet"
          )}
        </p>
        <div className="flex flex-wrap gap-2 pt-2">
          <Button
            size="sm"
            onClick={async () => {
              setProgress(0);
              const s = await initializeDeviceModel((p) => setProgress(p));
              setProgress(null);
              setAvail(await aiAvailability());
              alert("Device model: " + s);
            }}
          >
            Initialize device model
          </Button>
          {DEMOS.map((p) => (
            <Button key={p.id} size="sm" variant="soft" onClick={async () => { await seedDemo(p.id); alert(`Demo loaded: ${p.name}`); }}>Load {p.name} ({p.tag.toLowerCase()})</Button>
          ))}
          {progress != null && <span className="text-small">Downloading {Math.round(progress * 100)}%</span>}
        </div>
      </Card>
      <Card className="p-6">
        <p className="font-medium">Tables</p>
        <pre className="text-[13px]">{JSON.stringify(counts, null, 1)}</pre>
      </Card>
      <Card className="space-y-3 p-6">
        <p className="font-medium">Extraction + context for a message</p>
        <textarea className="w-full rounded-2xl bg-white p-3 text-[14px] ring-1 ring-line" rows={3} value={q} onChange={(e) => setQ(e.target.value)} aria-label="Test message" />
        <div className="flex gap-2">
          <Button size="sm" onClick={async () => {
            const p = await db.profile.get("me");
            const meds = await db.meds.toArray();
            setEx(JSON.stringify(regexExtract(q, p?.units ?? "mgdl", meds), null, 1));
          }}>Regex extract</Button>
          <Button size="sm" variant="soft" onClick={async () => { const c = await buildContext(q); setCtx(`${c.text.length} chars ≈ ${Math.round(c.text.length / 4)} tokens\n\n${c.text}`); }}>Build context</Button>
          <Button size="sm" variant="soft" onClick={async () => setExtra(JSON.stringify({ due: await dueNudges(), suggestions: await suggestReminders() }, null, 1))}>Reminders</Button>
        </div>
        {ex && <pre id="extract-out" className="max-h-80 overflow-auto rounded-2xl bg-white p-3 text-[12px]">{ex}</pre>}
        {extra && <pre className="max-h-80 overflow-auto rounded-2xl bg-white p-3 text-[12px]">{extra}</pre>}
        {ctx && <pre id="context-out" className="max-h-[480px] overflow-auto whitespace-pre-wrap rounded-2xl bg-white p-3 text-[12px]">{ctx}</pre>}
      </Card>
      <Card className="p-6">
        <p className="font-medium">Memories ({memories?.length ?? 0})</p>
        <ul className="mt-2 space-y-1 text-[14px]">{memories?.map((m) => <li key={m.id}>{m.pinned ? "📌 " : ""}[{m.category}] {m.text} · uses {m.uses}</li>)}</ul>
      </Card>
    </main>
  );
}
