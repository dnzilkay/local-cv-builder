import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = { robots: { index: false, follow: false } };

// Liste/panel sayfası /resumes'a taşındı; eski /builder bağlantıları ve yer imleri
// için kalıcı yönlendirme bırakıyoruz. Tekil editör hâlâ /builder/[id]'de.
export default function BuilderIndexPage() {
  redirect("/resumes");
}
