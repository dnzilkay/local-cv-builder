import { slugifyFilename } from "@/lib/filename";
import { migrateDocument } from "@/lib/migrate";
import type { ResumeDocument } from "@/types/resume";

const BACKUP_FORMAT = "local-cv-json-backup";
const BACKUP_VERSION = 1;
export const MAX_BACKUP_BYTES = 50 * 1024 * 1024;
export const MAX_BACKUP_DOCUMENTS = 100;

type BackupPayload = {
  format: typeof BACKUP_FORMAT;
  version: typeof BACKUP_VERSION;
  exportedAt: string;
  documents: ResumeDocument[];
};

/** Tek belge veya bütün arşiv için okunabilir, sürümlü JSON yedeği üretir. */
export function exportResumeBackup(documents: ResumeDocument[]) {
  if (documents.length === 0) throw new Error("Yedeklenecek CV bulunamadı.");
  if (documents.length > MAX_BACKUP_DOCUMENTS) throw new Error("Tek yedekte en fazla 100 CV bulunabilir.");
  const payload: BackupPayload = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    documents,
  };
  const bytes = new TextEncoder().encode(JSON.stringify(payload, null, 2));
  if (bytes.byteLength > MAX_BACKUP_BYTES) throw new Error("JSON yedeği 50 MB boyut sınırını aşıyor.");
  return bytes;
}

/** Yedeği doğrular ve mevcut kayıtların üzerine yazmaması için yeni kimlikler üretir. */
export function importResumeBackup(bytes: Uint8Array): ResumeDocument[] {
  if (bytes.byteLength === 0) throw new Error("Yedek dosyası boş.");
  if (bytes.byteLength > MAX_BACKUP_BYTES) throw new Error("JSON yedeği 50 MB boyut sınırını aşıyor.");

  let input: unknown;
  try {
    input = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    throw new Error("Yedek dosyası geçerli JSON değil.");
  }
  if (!input || typeof input !== "object") throw new Error("Yedek dosyasının yapısı geçersiz.");
  const payload = input as Partial<BackupPayload>;
  if (payload.format !== BACKUP_FORMAT || payload.version !== BACKUP_VERSION) {
    throw new Error("Desteklenmeyen yedek biçimi veya sürümü.");
  }
  if (!Array.isArray(payload.documents) || payload.documents.length === 0) {
    throw new Error("Yedekte geri yüklenecek CV bulunamadı.");
  }
  if (payload.documents.length > MAX_BACKUP_DOCUMENTS) {
    throw new Error("Yedek 100 CV sınırını aşıyor.");
  }

  const timestamp = new Date().toISOString();
  return payload.documents.map((candidate, index) => {
    const migrated = migrateDocument(candidate);
    if (!migrated) throw new Error(`Yedekteki ${index + 1}. CV doğrulanamadı.`);
    return {
      ...migrated,
      id: crypto.randomUUID(),
      createdAt: migrated.createdAt || timestamp,
      updatedAt: timestamp,
    };
  });
}

export function createBackupFilename(title?: string) {
  const date = new Date().toISOString().slice(0, 10);
  const prefix = title ? `${slugifyFilename(title) || "CV"}_CV` : "Local_CV_Tum_Belgeler";
  return `${prefix}_Yedek_${date}.json`;
}
