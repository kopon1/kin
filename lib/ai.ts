/* Hybrid AI layer: Firebase AI Logic (on-device Gemini Nano + cloud Gemini),
 * and a typed error so callers fall back to the local rule engine. Chrome's Prompt API is only
 * read directly to check whether Gemini Nano is available; all generation goes through the SDK.
 */
import type { FirebaseApp } from "firebase/app";
import type { GenerativeModel } from "firebase/ai";
import type { AIMode, Source } from "./types";
import { EXTRACTION_JSON_SCHEMA } from "./extract";
import { getSettings, patchSettings } from "./db";

// ── Config ─────────────────────────────────────────────────────────────────
const env = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};
export const CLOUD_MODEL = process.env.NEXT_PUBLIC_CLOUD_MODEL || "gemini-3.5-flash-lite";
export const CLOUD_DEEP_MODEL = process.env.NEXT_PUBLIC_CLOUD_DEEP_MODEL || "gemini-3.5-flash-lite";
const RECAPTCHA_KEY = process.env.NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY;
const APPCHECK_DEBUG = process.env.NEXT_PUBLIC_APPCHECK_DEBUG_TOKEN;

export const firebaseConfigured = Boolean(env.apiKey && env.projectId && env.appId);

export class NoAIError extends Error {
  constructor(msg = "No AI available") {
    super(msg);
    this.name = "NoAIError";
  }
}

// ── Chrome built-in Prompt API (Gemini Nano) minimal typings ────────────────
type Availability = "unavailable" | "downloadable" | "downloading" | "available";
interface LMSession {
  prompt(input: string, opts?: { responseConstraint?: object; signal?: AbortSignal }): Promise<string>;
  promptStreaming(input: string, opts?: { signal?: AbortSignal }): ReadableStream<string> & AsyncIterable<string>;
  destroy(): void;
}
interface LMStatic {
  availability(opts?: object): Promise<Availability>;
  create(opts?: {
    initialPrompts?: { role: "system" | "user" | "assistant"; content: string }[];
    monitor?: (m: EventTarget) => void;
    expectedInputs?: { type: string; languages?: string[] }[];
    expectedOutputs?: { type: string; languages?: string[] }[];
  }): Promise<LMSession>;
}
const LM = (): LMStatic | undefined =>
  typeof globalThis !== "undefined" ? ((globalThis as unknown as { LanguageModel?: LMStatic }).LanguageModel ?? undefined) : undefined;

const LANG_OPTS = {
  expectedInputs: [{ type: "text", languages: ["en"] }],
  expectedOutputs: [{ type: "text", languages: ["en"] }],
};

export type DeviceStatus = Availability | "unsupported";
export async function deviceStatus(): Promise<DeviceStatus> {
  const lm = LM();
  if (!lm) return "unsupported";
  // Some Chrome builds reject or don't support the language options, so ask again without them.
  let withOpts: Availability | null = null;
  try {
    withOpts = await lm.availability(LANG_OPTS);
    if (withOpts !== "unavailable") return withOpts;
  } catch {}
  try {
    return await lm.availability();
  } catch {
    return withOpts ?? "unsupported";
  }
}

/** Plain-language reason shown when Chrome says the on-device model can't run. */
export const isBrave = () => typeof navigator !== "undefined" && "brave" in navigator;
/** Why on-device AI isn't available, worded for the browser the person is actually using. */
export const deviceHint = () =>
  isBrave()
    ? "Brave doesn't include Gemini Nano, so on-device AI only works in Google Chrome. Kin uses the cloud (or its offline rules) here instead."
    : DEVICE_UNAVAILABLE_HINT;
export const DEVICE_UNAVAILABLE_HINT =
  "Chrome can't run Gemini Nano here. It needs about 22 GB of free disk space, 16 GB of RAM or a 4 GB GPU, and the Prompt API flag. Kin will use the cloud or its offline rules instead.";

export const isOnline = () => (typeof navigator === "undefined" ? true : navigator.onLine);

// ── Firebase lazy init ──────────────────────────────────────────────────────
let appPromise: Promise<FirebaseApp | null> | null = null;
async function getApp(): Promise<FirebaseApp | null> {
  if (!firebaseConfigured) return null;
  if (!appPromise)
    appPromise = (async () => {
      const { initializeApp, getApps } = await import("firebase/app");
      const app = getApps()[0] ?? initializeApp(env as Record<string, string>);
      // Firebase AI Logic requires App Check. A debug token alone is enough for local dev and judging.
      if (RECAPTCHA_KEY || APPCHECK_DEBUG) {
        try {
          // debug tokens only ever apply on localhost; production uses reCAPTCHA Enterprise
          if (APPCHECK_DEBUG && /^(localhost|127\.0\.0\.1)$/.test(location.hostname))
            (self as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN?: string | boolean }).FIREBASE_APPCHECK_DEBUG_TOKEN =
              APPCHECK_DEBUG === "true" ? true : APPCHECK_DEBUG;
          const { initializeAppCheck, ReCaptchaEnterpriseProvider } = await import("firebase/app-check");
          // With a debug token set, the SDK swaps in its debug provider, so the site key is never used.
          initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(RECAPTCHA_KEY || "debug-only"), isTokenAutoRefreshEnabled: true });
        } catch (e) {
          console.warn("[kin] App Check init failed", e);
        }
      }
      return app;
    })();
  return appPromise;
}

// ── Remote Config: swap cloud models without redeploying ───────────────────
let modelNames = { everyday: CLOUD_MODEL, deep: CLOUD_DEEP_MODEL, source: "env" as "env" | "remote_config" };
let rcPromise: Promise<void> | null = null;
async function loadRemoteConfig(app: FirebaseApp) {
  if (!rcPromise)
    rcPromise = (async () => {
      try {
        const { getRemoteConfig, fetchAndActivate, getValue } = await import("firebase/remote-config");
        const rc = getRemoteConfig(app);
        rc.settings.minimumFetchIntervalMillis = 60 * 60 * 1000;
        rc.defaultConfig = { cloud_model: CLOUD_MODEL, cloud_deep_model: CLOUD_DEEP_MODEL };
        // never block a reply on config: use cached/default values after 2.5 s or when offline
        await Promise.race([fetchAndActivate(rc).catch(() => false), new Promise((r) => setTimeout(r, 2500))]);
        const m = getValue(rc, "cloud_model");
        const d = getValue(rc, "cloud_deep_model");
        modelNames = {
          everyday: m.asString() || CLOUD_MODEL,
          deep: d.asString() || CLOUD_DEEP_MODEL,
          source: m.getSource() === "remote" || d.getSource() === "remote" ? "remote_config" : "env",
        };
      } catch (e) {
        console.warn("[kin] Remote Config unavailable, using built-in model names", e);
      }
    })();
  return rcPromise;
}

const modelCache = new Map<string, GenerativeModel>();
// A hanging network (Wi-Fi without internet) must not freeze Kin: give up and fall back.
const CLOUD_TIMEOUT_MS = { everyday: 15_000, extract: 8_000, deep: 60_000 } as const;

type Kind = "everyday" | "extract" | "deep";

async function getModel(kind: Kind, mode: AIMode, system: string): Promise<GenerativeModel | null> {
  const app = await getApp();
  if (!app) return null;
  await loadRemoteConfig(app);
  const key = `${kind}|${mode}|${modelNames.everyday}|${modelNames.deep}|${system.length}|${hash(system)}`;
  const hit = modelCache.get(key);
  if (hit) return hit;
  const { getAI, getGenerativeModel, GoogleAIBackend, InferenceMode, Schema } = await import("firebase/ai");
  const ai = getAI(app, { backend: new GoogleAIBackend() });

  const inferenceMode =
    kind === "deep"
      ? InferenceMode.ONLY_IN_CLOUD
      : mode === "device"
        ? InferenceMode.ONLY_ON_DEVICE
        : mode === "cloud"
          ? InferenceMode.PREFER_IN_CLOUD
          : InferenceMode.PREFER_ON_DEVICE;

  let model: GenerativeModel;
  if (kind === "extract") {
    model = getGenerativeModel(ai, {
      mode: inferenceMode,
      onDeviceParams: {
        createOptions: { initialPrompts: [{ role: "system", content: system }], ...LANG_OPTS } as never,
        promptOptions: { responseConstraint: EXTRACTION_JSON_SCHEMA as unknown as object },
      },
      inCloudParams: {
        model: modelNames.everyday,
        systemInstruction: system,
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: extractionCloudSchema(Schema),
          temperature: 0.1,
        },
      },
    }, { timeout: CLOUD_TIMEOUT_MS.extract });
  } else {
    model = getGenerativeModel(ai, {
      mode: inferenceMode,
      onDeviceParams: { createOptions: { initialPrompts: [{ role: "system", content: system }], ...LANG_OPTS } as never },
      inCloudParams: {
        model: kind === "deep" ? modelNames.deep : modelNames.everyday,
        systemInstruction: system,
        // Gemini 3 models think by default; keep it short so replies start streaming quickly.
        generationConfig: { temperature: kind === "deep" ? 0.3 : 0.7, thinkingConfig: { thinkingLevel: "LOW" } } as never,
      },
    }, { timeout: CLOUD_TIMEOUT_MS[kind] });
  }
  modelCache.set(key, model);
  return model;
}

function extractionCloudSchema(S: typeof import("firebase/ai").Schema) {
  return S.object({
    properties: {
      glucose: S.array({
        items: S.object({
          properties: {
            value: S.number(),
            unit: S.enumString({ enum: ["mg/dL", "mmol/L"] }),
            context: S.enumString({ enum: ["fasting", "before_meal", "after_meal", "bedtime", "random"] }),
          },
        }),
      }),
      meals: S.array({
        items: S.object({
          properties: {
            description: S.string(),
            mealType: S.enumString({ enum: ["breakfast", "lunch", "dinner", "snack"] }),
          },
        }),
      }),
      medications: S.array({
        items: S.object({ properties: { name: S.string(), status: S.enumString({ enum: ["taken", "skipped"] }) } }),
      }),
      water_ml: S.number(),
      activity: S.array({ items: S.object({ properties: { description: S.string(), minutes: S.number() } }) }),
      symptoms: S.array({ items: S.string() }),
      sleep_hours: S.number(),
      mood: S.number(),
      new_meds: S.array({
        items: S.object({ properties: { name: S.string(), dose: S.string(), times: S.array({ items: S.string() }), with_food: S.boolean() }, optionalProperties: ["with_food"] }),
      }),
      reminders: S.array({
        items: S.object({ properties: { title: S.string(), time: S.string(), kind: S.enumString({ enum: ["med", "meal", "water", "rest", "checkin", "custom"] }) } }),
      }),
      appointments: S.array({
        items: S.object({
          properties: {
            title: S.string(),
            date: S.string(),
            time: S.string(),
            kind: S.enumString({ enum: ["doctor", "lab", "checkup", "eye", "foot", "dental", "other"] }),
          },
        }),
      }),
      memories: S.array({
        items: S.object({
          properties: {
            fact: S.string(),
            category: S.enumString({
              enum: ["routine", "preference", "health", "food", "medication", "goal", "people", "other"],
            }),
          },
        }),
      }),
    },
    optionalProperties: ["sleep_hours", "mood", "appointments", "new_meds", "reminders"],
  });
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}

// ── Device model init (must follow a user gesture) ─────────────────────────
export async function initializeDeviceModel(onProgress?: (p: number) => void): Promise<DeviceStatus> {
  const status = await deviceStatus();
  if (status === "unsupported" || status === "unavailable") return status;
  const model = await getModel("everyday", "auto", "You are Kin.");
  // The download goes through the Firebase AI Logic SDK, like every other AI call
  if (model) await model.initializeDeviceModel(onProgress);
  const after = await deviceStatus();
  await patchSettings({ deviceModelReady: after === "available" });
  return after;
}

// ── Generation ──────────────────────────────────────────────────────────────
export interface GenResult {
  text: string;
  source: Source;
  ms: number;
}

async function recordInference(source: Source, ms: number, kind: string) {
  try {
    await patchSettings({ lastInference: { source, ms, at: Date.now(), kind } });
  } catch {}
}

/** Stream text through Firebase AI Logic (hybrid). Throws NoAIError when no model can run (callers use rules). */
/** House style: no em dashes (or spaced en dashes) and no runs of blank lines in anything Kin says. Models, especially
 *  Gemini Nano, don't reliably follow that instruction, so it's enforced on the text itself. */
export function noDashes(t: string) {
  return t
    .replace(/(\d)\s*[–—]\s*(\d)/g, "$1 to $2") // 70–180 → 70 to 180
    .replace(/\s*—\s*/g, ", ")
    .replace(/\s+–\s+/g, ", ")
    .replace(/,\s*([,.!?;:])/g, "$1")
    .replace(/^,\s*/gm, "")
    .replace(/,\s*$/gm, "")
    .replace(/[ \t]+$/gm, "") // trailing spaces
    .replace(/\n{3,}/g, "\n\n"); // Nano often emits several blank lines between paragraphs
}

/** After a 429 (free-tier quota), skip the cloud until it resets and use on-device or rules instead. */
let cloudPausedUntil = 0;
export const cloudPaused = () => Date.now() < cloudPausedUntil;
export function noteCloudError(e: unknown) {
  const msg = String((e as Error)?.message ?? e);
  if (/\b429\b|quota|rate.?limit|RESOURCE_EXHAUSTED/i.test(msg)) {
    const sec = Number(msg.match(/retry in ([\d.]+)s/i)?.[1] ?? 20);
    cloudPausedUntil = Date.now() + Math.min(60, Math.max(5, sec)) * 1000;
  }
}

export async function generateText(opts: {
  system: string;
  prompt: string;
  kind?: "everyday" | "deep";
  onChunk?: (full: string) => void;
  signal?: AbortSignal;
}): Promise<GenResult> {
  const { system, prompt, kind = "everyday", onChunk } = opts;
  const settings = await getSettings();
  const mode = settings.aiMode;
  // "On-device only" means nothing goes to the cloud, including deep summaries
  if (kind === "deep" && mode === "device") throw new NoAIError("Cloud disabled in On-device mode");
  const t0 = performance.now();
  const dev = await deviceStatus();
  const online = isOnline();

  // Every AI call goes through the Firebase AI Logic hybrid SDK.
  // Offline, force ONLY_ON_DEVICE so the SDK never tries the network.
  const stream = async (m: AIMode) => {
    const model = await getModel(kind, m, system);
    if (!model) return null;
    const res = await model.generateContentStream(prompt);
    let full = "";
    for await (const chunk of res.stream) {
      full += chunk.text();
      onChunk?.(noDashes(full));
    }
    const final = await res.response;
    const source: Source = final.inferenceSource === "on_device" ? "on_device" : "in_cloud";
    const ms = Math.round(performance.now() - t0);
    await recordInference(source, ms, kind);
    return { text: noDashes(full.trim() || final.text().trim()), source, ms };
  };

  if (firebaseConfigured) {
    const deviceOk = dev === "available" && kind !== "deep";
    const first: AIMode | null = online && !(cloudPaused() && deviceOk) ? mode : deviceOk ? "device" : null;
    if (first && first !== "device" && cloudPaused() && !deviceOk && kind !== "deep") throw new NoAIError("Cloud quota pause");
    if (first) {
      try {
        const r = await stream(first);
        if (r) return r;
      } catch (e) {
        noteCloudError(e);
        console.warn("[kin] Firebase AI Logic call failed", e);
      }
      // Cloud failed or timed out: retry on-device through the same SDK
      if (first !== "device" && deviceOk) {
        try {
          const r = await stream("device");
          if (r) return r;
        } catch (e) {
          console.warn("[kin] on-device retry failed", e);
        }
      }
    }
  }

  throw new NoAIError(
    !firebaseConfigured
      ? "Firebase isn't configured and on-device AI isn't available"
      : !online
        ? "Offline and on-device AI isn't ready"
        : "AI unavailable",
  );
}


/** Structured JSON extraction (hybrid). Returns null when no AI is available. */
export async function generateJSON(system: string, prompt: string, timeoutMs = 9000): Promise<{ data: unknown; source: Source } | null> {
  const settings = await getSettings();
  const dev = await deviceStatus();
  const online = isOnline();
  const run = async (): Promise<{ data: unknown; source: Source } | null> => {
    if (firebaseConfigured && (online || dev === "available")) {
      try {
        const model = await getModel("extract", online ? settings.aiMode : "device", system);
        if (model) {
          const res = await model.generateContent(prompt);
          const txt = res.response.text();
          return {
            data: JSON.parse(stripFences(txt)),
            source: res.response.inferenceSource === "on_device" ? "on_device" : "in_cloud",
          };
        }
      } catch (e) {
        noteCloudError(e);
        console.warn("[kin] firebase extract failed", e);
      }
    }
    return null;
  };
  return Promise.race([
    run().catch(() => null),
    new Promise<null>((r) => setTimeout(() => r(null), timeoutMs)),
  ]);
}

const stripFences = (s: string) => s.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();

export async function aiAvailability() {
  const dev = await deviceStatus();
  const app = isOnline() ? await getApp() : null;
  if (app) await loadRemoteConfig(app);
  return {
    firebaseConfigured,
    device: dev,
    online: isOnline(),
    cloudModel: modelNames.everyday,
    deepModel: modelNames.deep,
    modelSource: modelNames.source,
    anyAI: dev === "available" || (firebaseConfigured && isOnline()),
  };
}

// ── Images: read a photo (prescription, pill bottle, glucose meter, meal, appointment card) ──
/** Multimodal through Firebase AI Logic. Cloud Gemini reads photos best, so it goes first when
 *  online; in "On-device only" mode or offline, Gemini Nano reads the image on the device. */
export async function analyzeImage(prompt: string, image: { data: string; mimeType: string }): Promise<{ data: unknown; source: Source } | null> {
  if (!firebaseConfigured) return null;
  const app = await getApp();
  if (!app) return null;
  const settings = await getSettings();
  const online = isOnline();
  const { getAI, getGenerativeModel, GoogleAIBackend, InferenceMode } = await import("firebase/ai");
  const ai = getAI(app, { backend: new GoogleAIBackend() });
  const mode = !online ? InferenceMode.ONLY_ON_DEVICE : settings.aiMode === "device" ? InferenceMode.PREFER_ON_DEVICE : InferenceMode.PREFER_IN_CLOUD;
  const model = getGenerativeModel(
    ai,
    {
      mode,
      onDeviceParams: { createOptions: { expectedInputs: [{ type: "text", languages: ["en"] }, { type: "image" }], expectedOutputs: LANG_OPTS.expectedOutputs } as never },
      inCloudParams: {
        model: modelNames.everyday,
        generationConfig: { responseMimeType: "application/json", temperature: 0.1, thinkingConfig: { thinkingLevel: "LOW" } } as never,
      },
    },
    { timeout: 30_000 },
  );
  const t0 = performance.now();
  const res = await model.generateContent([prompt, { type: "inlineData", inlineData: image }]);
  const source: Source = res.response.inferenceSource === "on_device" ? "on_device" : "in_cloud";
  await recordInference(source, Math.round(performance.now() - t0), "everyday");
  return { data: JSON.parse(stripFences(res.response.text())), source };
}
