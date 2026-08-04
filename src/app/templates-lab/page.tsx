import type { Metadata } from "next";
import { TemplateLabClient } from "@/components/cv-templates/experimental/TemplateLabClient";

export const metadata: Metadata = {
  title: "Deneysel şablonlar",
  description: "Yeni yerleşim denemelerini kendi CV verinizle önizleyin.",
};

export default function TemplateLabPage() {
  return <TemplateLabClient />;
}
