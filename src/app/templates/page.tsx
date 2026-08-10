import type { Metadata } from "next";
import { TemplatesClient } from "@/components/templates/TemplatesClient";

export const metadata: Metadata = {
  title: "Şablonlar",
  description: "Bütün CV tasarımlarını kendi verinle önizle ve seçtiğinle yeni bir belge aç.",
  alternates: { canonical: "/templates" },
};

export default function TemplatesPage() {
  return <TemplatesClient />;
}
