import type { Tab } from "./TabBar";
export type Overlay =
  | { name: "log" }
  | { name: "checkin" }
  | { name: "summary" }
  | { name: "memory" }
  | { name: "glucose" }
  | { name: "water" }
  | { name: "appointment"; id: number };
export interface Nav {
  setTab: (t: Tab) => void;
  open: (o: Overlay) => void;
  ask: (prompt: string) => void;
}
