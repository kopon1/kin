import type { Metadata } from "next";
import { Nav } from "@/components/landing/Nav";
import { Footer } from "@/components/landing/Sections";
import { Research } from "@/components/landing/Research";

export const metadata: Metadata = {
  title: "Research · The evidence behind Kin",
  description: "How many people live with diabetes, how many are undiagnosed, how control is slipping, and why care between visits matters. Charts redrawn from IDF, WHO and NEJM sources.",
};

export default function ResearchPage() {
  return (
    <div className="overflow-x-clip bg-white">
      <Nav />
      <Research />
      <Footer />
    </div>
  );
}
