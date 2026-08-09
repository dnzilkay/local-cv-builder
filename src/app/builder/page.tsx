import { redirect } from "next/navigation";

// Liste/panel sayfası /resumes'a taşındı; eski /builder bağlantıları ve yer imleri
// için kalıcı yönlendirme bırakıyoruz. Tekil editör hâlâ /builder/[id]'de.
export default function BuilderIndexPage() {
  redirect("/resumes");
}
