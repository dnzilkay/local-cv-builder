import type { Metadata } from "next";
import { BuilderDashboard } from "@/components/BuilderDashboard";

export const metadata: Metadata = { title: "CV’lerim" };

export default function BuilderPage() {
  return <BuilderDashboard />;
}
