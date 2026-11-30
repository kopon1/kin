/* Background jobs that outlive the screen that started them.
 * A chat reply, a doctor summary or an appointment prep keeps running when you switch screens;
 * when you come back, the screen picks up the live progress (or the saved result). */
import { useSyncExternalStore } from "react";

export interface Job<T = unknown> {
  status: "running" | "done" | "error";
  phase?: string;
  draft?: string;
  /** safety card to show immediately while the reply is still being written */
  safety?: "low" | "urgent";
  partial?: unknown;
  result?: T;
  startedAt: number;
}

const jobs = new Map<string, Job>();
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export function patchJob(key: string, patch: Partial<Job>) {
  const cur = jobs.get(key) ?? { status: "running" as const, startedAt: Date.now() };
  jobs.set(key, { ...cur, ...patch });
  emit();
}

/** Start a job unless one with the same key is already running. */
export async function runJob<T>(key: string, fn: (update: (p: Partial<Job>) => void) => Promise<T>): Promise<T | undefined> {
  if (jobs.get(key)?.status === "running") return undefined;
  jobs.set(key, { status: "running", startedAt: Date.now() });
  emit();
  try {
    const result = await fn((p) => patchJob(key, p));
    patchJob(key, { status: "done", result, draft: undefined, phase: undefined });
    return result;
  } catch (e) {
    patchJob(key, { status: "error", draft: undefined, phase: undefined });
    throw e;
  }
}

export const getJob = (key: string) => jobs.get(key);

export function useJob<T = unknown>(key: string): Job<T> | undefined {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => jobs.get(key) as Job<T> | undefined,
    () => undefined,
  );
}
