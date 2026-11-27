import type { Units } from "./types";

export const MMOL = 18.0182;
export const toMgdl = (v: number, unit: Units) => (unit === "mmol" ? Math.round(v * MMOL) : Math.round(v));
export const fromMgdl = (mg: number, unit: Units) => (unit === "mmol" ? Math.round((mg / MMOL) * 10) / 10 : Math.round(mg));
export const unitLabel = (u: Units) => (u === "mmol" ? "mmol/L" : "mg/dL");
export const fmtGlucose = (mg: number, u: Units) => `${fromMgdl(mg, u)} ${unitLabel(u)}`;

export type GlucoseBand = "low" | "in" | "high" | "urgent";
export function band(mg: number, low = 70, high = 180): GlucoseBand {
  if (mg < 70) return "low";
  if (mg > 300) return "urgent";
  if (mg < low) return "low";
  if (mg > high) return "high";
  return "in";
}
export const bandLabel: Record<GlucoseBand, string> = {
  low: "Low",
  in: "In range",
  high: "Above range",
  urgent: "Very high",
};
export const bandTone: Record<GlucoseBand, "green" | "amber" | "orange"> = {
  low: "orange",
  in: "green",
  high: "amber",
  urgent: "orange",
};
