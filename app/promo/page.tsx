import type { Metadata } from "next";
import { Promo } from "@/components/promo/Promo";

export const metadata: Metadata = { title: "Kin promo", robots: { index: false } };

/** 1920×1080 promo animation. Render to video with: node scripts/render-promo.mjs */
export default function PromoPage() {
  return <Promo />;
}
