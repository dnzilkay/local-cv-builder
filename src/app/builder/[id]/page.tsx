import type { Metadata } from "next";
import { ResumeEditor } from "@/components/ResumeEditor";

export const metadata: Metadata = {
  title: "Editör / Editor",
  robots: { index: false, follow: false },
};

export default async function ResumeEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ResumeEditor id={id} />;
}
