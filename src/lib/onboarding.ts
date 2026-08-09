"use client";

import { saveDocument, saveProfile } from "@/lib/db";
import { documentToProfile, profileToDocument } from "@/lib/defaults";
import type { ProfileRecord, ResumeDocument } from "@/types/resume";

export type StartResult = { profile: ProfileRecord; cv: ResumeDocument };

/**
 * "Her yol profile akar" kararının tek uygulama noktası. Üç giriş kapısı da
 * (sihirbaz, yerel içe aktarma, boş başlangıç) buradan geçer: gelen içerik önce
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
