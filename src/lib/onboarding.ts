"use client";

import { saveDocument, saveProfile } from "@/lib/db";
import { documentToProfile, profileToDocument } from "@/lib/defaults";
import { importJsonResumeText } from "@/lib/json-resume";
import type { Locale, ProfileRecord, ResumeDocument } from "@/types/resume";

export type StartResult = { profile: ProfileRecord; cv: ResumeDocument };

/**
 * "Her yol profile akar" kararının tek uygulama noktası. Üç giriş kapısı da
 * (sihirbaz, AI ile içe aktarma, boş başlangıç) buradan geçer: gelen içerik önce
 * kanonik bir **profile** kaydedilir, sonra o profilden ilk CV türetilir. Böylece
 * bilgi profilde yaşar; CV onun bir görünümü olur ve kullanıcı doğrudan gerçek bir
 * CV ile editöre düşer.
 *
 * Model kasıtlı olarak "anlık kopya"dır: `documentToProfile`/`profileToDocument`
 * yeni kimlikler üretir, dolayısıyla profil ile türetilen CV sonradan bağımsız
 * değişir. Senkron (CV→profil güncelle) kullanıcı kontrolünde, ayrı bir eylemdir.
 */
export async function startFromContent(
  source: ResumeDocument,
  profileName: string,
): Promise<StartResult> {
  const profile = await saveProfile(documentToProfile(source, profileName));
  const cv = await saveDocument(profileToDocument(profile));
  return { profile, cv };
}

/**
 * AI aracından yapıştırılan yanıtı içe aktarıp `startFromContent` üzerinden profile
 * ve ilk CV'ye dönüştürür. Hem dashboard hem landing bu tek yoldan geçer; böylece
 * "AI ile içe aktar → profil → CV" davranışı tek yerde tanımlı kalır. Profil adı
 * kişinin adından türetilir, boşsa belge başlığına düşer.
 */
export async function startFromAiImport(pasted: string, locale: Locale): Promise<StartResult> {
  const document = importJsonResumeText(pasted, locale);
  return startFromContent(document, document.header.fullName || document.title);
}
