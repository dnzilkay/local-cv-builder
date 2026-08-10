import type { Metadata } from "next";
import { BuilderDashboard } from "@/components/BuilderDashboard";

export const metadata: Metadata = {
  title: "CV’lerim",
  robots: { index: false, follow: false },
};

export default function ResumesPage() {
  return <BuilderDashboard />;
}
