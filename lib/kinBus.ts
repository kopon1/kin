/* App-wide mascot reactions. Anything can call kinReact(); every listening Kin on screen plays it,
 * and if no Kin is visible a small one pops up in the corner (KinReactor). */
export type KinReaction = "success" | "celebrate" | "oops" | "sad" | "love" | "surprise";
export interface KinReactDetail { kind: KinReaction; text?: string }

export function kinReact(kind: KinReaction, text?: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<KinReactDetail>("kin:react", { detail: { kind, text } }));
}
