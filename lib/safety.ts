import type { SafetyLevel } from "./types";

/** Hardcoded safety rules. Never model-dependent. */
export interface SafetyAlert {
  level: SafetyLevel;
  title: string;
  body: string;
  steps: string[];
}

const URGENT_SYMPTOMS: [RegExp, string][] = [
  [/\bvomit(ing|ed)?\b|throwing up|can'?t keep (anything|fluids|food) down/i, "vomiting"],
  [/\bconfus(ed|ion)\b|disoriented/i, "confusion"],
  [/chest pain|chest (hurts|tight)|pain in my chest/i, "chest pain"],
  [/(trouble|hard|difficult(y)?|can'?t|cannot) breath(e|ing)|short(ness)? of breath/i, "trouble breathing"],
  [/\bfaint(ed|ing)?\b|passed out|unconscious/i, "fainting"],
];

export const LOW_ALERT: SafetyAlert = {
  level: "low",
  title: "Let's treat this low now",
  body: "Your glucose is under 70 mg/dL (3.9 mmol/L).",
  steps: [
    "Have 15 g of fast carbs: ½ cup (120 ml) juice or regular soda, 4 glucose tablets, or 1 tablespoon of sugar or honey.",
    "Sit down and rest. Recheck in 15 minutes.",
    "Still under 70? Repeat the 15 g and recheck again.",
    "Once you're back in range, have a small snack if your next meal is more than an hour away.",
    "If you feel confused, can't swallow, or it keeps dropping, get help now: call emergency services.",
  ],
};

export function urgentAlert(reason: string): SafetyAlert {
  return {
    level: "urgent",
    title: "Please contact your care team now",
    body: reason,
    steps: [
      "Call your doctor or diabetes care team right away.",
      "If you have chest pain, trouble breathing, confusion, or can't keep fluids down, call emergency services (911 / 112 / 999).",
      "If you can, check for ketones and keep sipping water.",
      "Don't drive yourself. Ask someone to stay with you.",
    ],
  };
}

export function assessSafety(text: string, glucoseMgdl: number[]): SafetyAlert | null {
  const symptoms = URGENT_SYMPTOMS.filter(([re]) => re.test(text)).map(([, n]) => n);
  const veryHigh = glucoseMgdl.filter((v) => v > 300);
  const low = glucoseMgdl.filter((v) => v < 70);
  if (symptoms.length) return urgentAlert(`You mentioned ${symptoms.join(" and ")}.`);
  if (veryHigh.length) return urgentAlert(`A reading of ${Math.max(...veryHigh)} mg/dL is over 300 mg/dL (16.7 mmol/L).`);
  if (low.length) return LOW_ALERT;
  return null;
}

export const NOT_MEDICAL_ADVICE =
  "Kin is not medical advice. It doesn't diagnose and never changes your medication. Always follow your care team.";
