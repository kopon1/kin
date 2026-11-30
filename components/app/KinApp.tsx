"use client";
import { useCallback, useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { db } from "@/lib/db";
import { fireDueNudges, REMINDER_TICK_MS } from "@/lib/reminders";
import { doseSlotsFor } from "@/lib/stats";
import type { Nudge } from "@/lib/types";
import { useOnline } from "@/lib/hooks";
import { TabBar, type Tab } from "./TabBar";
import { OfflineBanner, ReminderBanner } from "./Banners";
import { Onboarding } from "./Onboarding";
import { Home } from "./screens/Home";
import { Chat } from "./screens/Chat";
import { Meds } from "./screens/Meds";
import { Calendar, AppointmentDetail } from "./screens/Calendar";
import { You } from "./screens/You";
import { Log } from "./screens/Log";
import { Checkin } from "./screens/Checkin";
import { Summary } from "./screens/Summary";
import { Memory } from "./screens/Memory";
import { Glucose } from "./screens/Glucose";
import { KinReactor } from "./KinReactor";
import { Water } from "./screens/Water";
import { markDose } from "./actions";
import type { Nav, Overlay } from "./nav";
import { KinLogo } from "@/components/kin/KinMark";
import { Kin } from "@/components/kin/Kin";
import { Sidebar, ExitPhonePreview } from "./Sidebar";
import { useView } from "./view";
import { cn } from "@/lib/cn";

const LOADING = "loading" as const;

const TAB_FADE = { duration: 0.32, ease: [0.19, 1, 0.22, 1] as const };

export function KinApp() {
  const profile = useLiveQuery(() => db.profile.get("me"), [], LOADING);
  const [tab, setTab] = useState<Tab>(() => {
    if (typeof window === "undefined") return "home";
    const p = new URLSearchParams(window.location.search).get("tab") as Tab | null;
    return p && ["home", "calendar", "chat", "meds", "you"].includes(p) ? p : "home";
  });
  const [stack, setStack] = useState<Overlay[]>([]);
  const [seedingName, setSeedingName] = useState<string | null>(null);
  const [replaying, setReplaying] = useState(false);
  useEffect(() => {
    const on = () => setReplaying(true);
    window.addEventListener("kin:replay-onboarding", on);
    return () => window.removeEventListener("kin:replay-onboarding", on);
  }, []);
  useEffect(() => {
    const on = (e: Event) => {
      setSeedingName((e as CustomEvent).detail as string | null);
      if (!(e as CustomEvent).detail) {
        setStack([]);
        setTab("home");
      }
    };
    window.addEventListener("kin:seeding", on);
    return () => window.removeEventListener("kin:seeding", on);
  }, []);
  const [pendingAsk, setPendingAsk] = useState<string | null>(null);
  const [banner, setBanner] = useState<Nudge | null>(null);
  const online = useOnline();
  const view = useView();
  const phone = view === "phone";

  useEffect(() => {
    import("@/lib/demo").then((m) => m.rollDemoForward()).catch(() => {});
  }, []);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const want = q.get("demo");
    if (want) {
      db.profile.get("me").then(async (pr) => {
        const { seedDemo, isDemoId, DEMOS } = await import("@/lib/demo");
        const id = isDemoId(want) ? want : "maya";
        const name = DEMOS.find((x) => x.id === id)!.name;
        // a named demo always switches patients; ?demo=1 keeps whichever demo is already loaded
        const switching = pr?.isDemo && isDemoId(want) && pr.name !== name;
        if (!pr || switching || (!pr.isDemo && confirm(`Load the demo patient ${name}? This replaces the data Kin has on this device.`))) {
          await seedDemo(id);
        }
        window.history.replaceState(null, "", "/app/");
      });
    }
  }, []);

  // reminder engine tick
  useEffect(() => {
    if (profile === LOADING || !profile?.onboarded) return;
    const tick = async () => {
      const fired = await fireDueNudges();
      if (fired.length) setBanner(fired[fired.length - 1]);
    };
    tick();
    const id = setInterval(tick, REMINDER_TICK_MS);
    return () => clearInterval(id);
  }, [profile]);

  const nav: Nav = {
    setTab: (t) => {
      setStack([]);
      setTab(t);
    },
    open: (o) => setStack((s) => [...s, o]),
    ask: (q) => {
      setStack([]);
      setPendingAsk(q);
      setTab("chat");
    },
  };
  const back = useCallback(() => setStack((s) => s.slice(0, -1)), []);
  const top = stack[stack.length - 1];

  let body: React.ReactNode = null;
  if (seedingName)
    body = (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center" role="status" aria-live="polite">
        <Kin size={110} mood="thinking" />
        <p className="font-display text-[20px] font-semibold tracking-[-0.02em]">Loading {seedingName}&apos;s month…</p>
        <p className="shimmer text-[14px] text-ink-soft">Readings, meds, visits and memories</p>
      </div>
    );
  else if (replaying) body = <Onboarding replay onDone={() => { setReplaying(false); setTab("home"); }} />;
  else if (profile === LOADING) body = <div className="flex flex-1 items-center justify-center"><Kin size={90} mood="sleepy" /></div>;
  else if (!profile?.onboarded) body = <Onboarding onDone={() => setTab("home")} />;
  else
    body = (
      <>
        <OfflineBanner show={!online} />
        <ReminderBanner
          nudge={banner}
          onDismiss={() => setBanner(null)}
          onOpen={() => {
            if (banner?.kind === "med") nav.setTab("meds");
            else if (banner?.kind === "checkin") nav.open({ name: "checkin" });
            else if (banner?.kind === "appointment") nav.setTab("calendar");
            setBanner(null);
          }}
          onDone={
            banner?.kind === "med"
              ? async () => {
                  const meds = await db.meds.filter((m) => m.active).toArray();
                  const logs = await db.logs.where("at").above(Date.now() - 86400000).toArray();
                  const slot = doseSlotsFor(Date.now(), meds, logs).find((s) => s.med.id === banner.medId && s.status === "due");
                  if (slot) await markDose(slot);
                  setBanner(null);
                }
              : undefined
          }
        />
        <main className={tab === "chat" && !top ? "flex min-h-0 flex-1 flex-col" : "min-h-0 flex-1 overflow-y-auto"} id="kin-main">
          {tab === "chat" ? (
            <motion.div key="chat" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={TAB_FADE} className="flex min-h-0 w-full flex-1 flex-col">
              <Chat pending={pendingAsk} onPendingUsed={() => setPendingAsk(null)} nav={nav} />
            </motion.div>
          ) : (
            <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={TAB_FADE} className={cn("mx-auto w-full", tab === "home" ? "max-w-[1120px]" : "max-w-[780px]")}>
              {tab === "home" && <Home nav={nav} />}
              {tab === "meds" && <Meds />}
              {tab === "calendar" && <Calendar nav={nav} />}
              {tab === "you" && <You nav={nav} onReset={() => setTab("home")} />}
            </motion.div>
          )}
        </main>
        <AnimatePresence>
          {top && (
            <motion.div
              key={stack.length + top.name}
              className="absolute inset-0 z-30 overflow-y-auto bg-white"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 34, stiffness: 330 }}
            >
              <div className="mx-auto w-full max-w-[780px] @3xl:pt-4">
              {top.name === "log" && <Log onBack={back} />}
              {top.name === "checkin" && <Checkin onBack={back} />}
              {top.name === "summary" && <Summary onBack={back} />}
              {top.name === "memory" && <Memory onBack={back} />}
              {top.name === "glucose" && <Glucose onBack={back} />}
              {top.name === "water" && <Water onBack={back} />}
              {top.name === "appointment" && <AppointmentDetail id={top.id} onBack={back} nav={nav} />}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <TabBar active={tab} onChange={nav.setTab} className={phone ? undefined : "md:hidden"} />
        <KinReactor className={cn("pointer-events-none absolute right-4 z-40", phone ? "bottom-[104px]" : "bottom-[104px] md:bottom-6 md:right-8")} />
        <div id="kin-layer" className="pointer-events-none absolute inset-0 z-50" />
      </>
    );

  const ready = profile !== LOADING && !!profile?.onboarded;

  // Framed iPhone preview (desktop only; phones always get the native layout)
  if (phone)
    return (
      <div className="min-h-dvh bg-white md:flex md:items-center md:justify-center md:gap-16 md:bg-bg-soft md:py-8 print:bg-white">
        <aside className="no-print hidden max-w-[260px] md:block">
          <Link href="/" className="inline-block"><KinLogo /></Link>
          <p className="mt-4 font-display text-[28px] leading-tight font-semibold tracking-[-0.03em]">Your diabetes, remembered.</p>
          <p className="mt-3 text-[14.5px] text-ink-soft">
            This is how Kin looks on a phone. In Chrome, Kin thinks on your device with Gemini Nano.
          </p>
        </aside>
        <div className="@container relative mx-auto flex h-dvh w-full max-w-[430px] flex-col overflow-hidden bg-white md:mx-0 md:h-[min(880px,calc(100dvh-64px))] md:w-[393px] md:rounded-[44px] md:shadow-[0_30px_80px_rgba(0,0,0,0.10)] md:ring-1 md:ring-line print:h-auto print:overflow-visible print:shadow-none print:ring-0">
          {body}
        </div>
        <ExitPhonePreview />
      </div>
    );

  // Web layout: sidebar + wide content on desktop, native tab-bar layout on phones
  if (!ready)
    return (
      <div className="min-h-dvh bg-white md:flex md:flex-col md:items-center md:justify-center md:bg-bg-soft md:py-8">
        <Link href="/" className="no-print absolute top-6 left-8 hidden md:inline-block"><KinLogo /></Link>
        <div className="@container relative mx-auto flex h-dvh w-full max-w-[480px] flex-col overflow-hidden bg-white md:h-[min(820px,calc(100dvh-64px))] md:rounded-[32px] md:shadow-[0_24px_70px_rgba(0,0,0,0.08)] md:ring-1 md:ring-line">
          {body}
        </div>
      </div>
    );

  return (
    <div className="min-h-dvh bg-white md:grid md:grid-cols-[264px_minmax(0,1fr)] print:block">
      <Sidebar tab={tab} nav={nav} />
      <div className="@container relative flex h-dvh flex-col overflow-hidden print:h-auto print:overflow-visible">{body}</div>
    </div>
  );
}
