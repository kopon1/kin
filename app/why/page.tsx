import type { Metadata } from "next";
import { Nav } from "@/components/landing/Nav";
import { Footer } from "@/components/landing/Sections";
import { WhyPage } from "@/components/landing/Why";

export const metadata: Metadata = {
  title: "Why Kin · Diabetes is lived between appointments",
  description: "What diabetes is, how many people it affects, and why a private, offline-ready AI companion helps in the hours between doctor visits.",
};

export default function Why() {
  return (
    <div className="overflow-x-clip bg-white">
      <Nav />
      <main>
        <WhyPage />
      </main>
      <Footer />
    </div>
  );
}
