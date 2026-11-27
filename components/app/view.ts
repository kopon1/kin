"use client";
import { useSyncExternalStore } from "react";

/** "web" = full desktop layout (default). "phone" = framed iPhone preview on desktop. */
export type View = "web" | "phone";
const KEY = "kin-view";
const listeners = new Set<() => void>();

function read(): View {
  try {
    const q = new URLSearchParams(window.location.search).get("view");
    if (q === "phone" || q === "web") return q;
    return localStorage.getItem(KEY) === "phone" ? "phone" : "web";
  } catch {
    return "web";
  }
}

export function setView(v: View) {
  try {
    localStorage.setItem(KEY, v);
    const u = new URL(window.location.href);
    if (u.searchParams.has("view")) {
      u.searchParams.delete("view");
      window.history.replaceState(null, "", u.pathname + u.search);
    }
  } catch {}
  listeners.forEach((l) => l());
}

export function useView(): View {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    read,
    () => "web",
  );
}
