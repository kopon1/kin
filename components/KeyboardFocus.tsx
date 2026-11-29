"use client";
import { useEffect } from "react";

/** Show focus rings only while someone navigates with the keyboard. */
export function KeyboardFocus() {
  useEffect(() => {
    const root = document.documentElement;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Tab" || e.key.startsWith("Arrow")) root.dataset.kbd = "1";
    };
    const pointer = () => delete root.dataset.kbd;
    window.addEventListener("keydown", key, true);
    window.addEventListener("pointerdown", pointer, true);
    return () => {
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("pointerdown", pointer, true);
    };
  }, []);
  return null;
}
