import type { Metadata } from "next";
import { ResumeWizard } from "@/components/wizard/ResumeWizard";

export const metadata: Metadata = {
  title: "CV Sihirbazı",
  robots: { index: false, follow: false },
};

export default async function ResumeWizardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ResumeWizard id={id} />;
}
