import type { Metadata } from "next";
import { KinApp } from "@/components/app/KinApp";
import { Intro } from "@/components/app/Intro";

export const metadata: Metadata = { title: "Kin" };

export default function AppPage() {
  return (
    <>
      <KinApp />
      <Intro />
    </>
  );
}
