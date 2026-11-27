import type { Metadata } from "next";
import { KinApp } from "@/components/app/KinApp";

export const metadata: Metadata = { title: "Kin" };

export default function AppPage() {
  return <KinApp />;
}
