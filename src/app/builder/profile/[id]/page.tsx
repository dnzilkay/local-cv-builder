import type { Metadata } from "next";
import { ProfileEditor } from "@/components/ProfileEditor";

export const metadata: Metadata = {
  title: "Profil düzenle / Edit profile",
  robots: { index: false, follow: false },
};

export default async function ProfileEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ProfileEditor id={id} />;
}
