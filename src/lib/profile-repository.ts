"use client";

import { getProfile, saveProfile } from "@/lib/db";
import type { DocumentRepository } from "@/lib/use-resume-document";
import type { ProfileRecord } from "@/types/resume";

/**
 * Profil düzenleme sayfasının kullandığı depo arabirimi. Editör hook'u yalnızca
 * belgeyi tanır; profilin kimliği ve adı gibi belge dışı alanlar burada, tek bir
 * yerde tutulur. `rename`, belgeyi kaydeden yolla aynı kaydı hedeflediği için her
 * iki yol da closure'daki `record`'u günceller ve birbirinin alanını korur.
 */
export type ProfileRepository = DocumentRepository & {
  /** En son kaydedilen profil adı; belge yüklendikten sonra anlamlıdır. */
  currentName: () => string;
  /** Profili yeniden adlandırır; belge içeriğine dokunmaz. */
  rename: (name: string) => Promise<string>;
};

export function createProfileRepository(): ProfileRepository {
  let record: ProfileRecord | null = null;
  return {
    async load(id) {
      record = await getProfile(id);
      return record?.document ?? null;
    },
    async save(document) {
      if (!record) {
        // Kaydetme her zaman bir yüklemeden sonra gelir; kayıt yoksa profil
        // silinmiş demektir ve sessizce üstüne yazmak yeni bir kayıt yaratırdı.
        throw new Error("Düzenlenen profil bulunamadı; kaydedilemedi.");
      }
      const saved = await saveProfile({ ...record, document });
      record = saved;
      return saved.document;
    },
    currentName() {
      return record?.name ?? "";
    },
    async rename(name) {
      if (!record) {
        throw new Error("Düzenlenen profil bulunamadı; yeniden adlandırılamadı.");
      }
      const saved = await saveProfile({ ...record, name });
      record = saved;
      return saved.name;
    },
  };
}
