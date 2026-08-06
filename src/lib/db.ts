"use client";

import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import { migrateDocument } from "@/lib/migrate";
import { profileRecordSchema, resumeDocumentSchema } from "@/lib/resume-schema";
import type { ProfileRecord, ResumeDocument } from "@/types/resume";

/**
 * Depoda ham kayıt tutulur; okurken `migrateDocument` ile güncel şemaya taşınır.
 * Böylece eski sürümle oluşturulmuş belgeler kaybolmaz.
 */
interface LocalCvDatabase extends DBSchema {
  documents: {
    key: string;
    value: ResumeDocument;
    indexes: { "by-updated": string };
  };
  /** Belgelerden bağımsız, tekrar kullanılabilir kariyer profilleri. */
  profiles: {
    key: string;
    value: ProfileRecord;
    indexes: { "by-updated": string };
  };
}

let databasePromise: Promise<IDBPDatabase<LocalCvDatabase>> | null = null;

function getDatabase() {
  if (!databasePromise) {
    databasePromise = openDB<LocalCvDatabase>("local-cv-builder", 2, {
      // Sürüm yükseltmesi yalnızca eksik depoları ekler; mevcut belge verisine
      // dokunmaz, böylece v1 kullanıcılarının CV'leri olduğu gibi korunur.
      upgrade(database) {
        if (!database.objectStoreNames.contains("documents")) {
          const documents = database.createObjectStore("documents", { keyPath: "id" });
          documents.createIndex("by-updated", "updatedAt");
        }
        if (!database.objectStoreNames.contains("profiles")) {
          const profiles = database.createObjectStore("profiles", { keyPath: "id" });
          profiles.createIndex("by-updated", "updatedAt");
        }
      },
    });
  }
  return databasePromise;
}

export type DocumentSummary = {
  id: string;
  title: string;
  locale: ResumeDocument["locale"];
  targetRole: string;
  updatedAt: string;
  blockCount: number;
  /** Şema doğrulamasından geçemeyen kayıtlar listede işaretlenir. */
  broken: boolean;
};

export async function listDocuments(): Promise<DocumentSummary[]> {
  const database = await getDatabase();
  const records = await database.getAllFromIndex("documents", "by-updated");
  return records.toReversed().map((record) => {
    const migrated = migrateDocument(record);
    return {
      id: record.id,
      title: migrated?.title ?? record.title ?? "—",
      locale: migrated?.locale ?? "tr",
      targetRole: migrated?.targetRole ?? "",
      updatedAt: migrated?.updatedAt ?? record.updatedAt ?? "",
      blockCount: migrated?.blocks.length ?? 0,
      broken: migrated === null,
    };
  });
}

/** Şemadan geçen bütün belgeler, en yeni önce; bozuk kayıtlar atlanır. */
export async function loadAllDocuments(): Promise<ResumeDocument[]> {
  const database = await getDatabase();
  const records = await database.getAllFromIndex("documents", "by-updated");
  return records
    .toReversed()
    .map((record) => migrateDocument(record))
    .filter((document): document is ResumeDocument => document !== null);
}

export async function getDocument(id: string): Promise<ResumeDocument | null> {
  const record = await (await getDatabase()).get("documents", id);
  return record ? migrateDocument(record) : null;
}

export async function saveDocument(document: ResumeDocument) {
  const next = { ...document, updatedAt: new Date().toISOString() };
  const parsed = resumeDocumentSchema.safeParse(next);
  if (!parsed.success) {
    throw new Error("Belge güvenli biçimde kaydedilemedi; bazı alanlar izin verilen sınırları aşıyor.");
  }
  await (await getDatabase()).put("documents", parsed.data);
  return parsed.data;
}

export async function deleteDocument(id: string) {
  await (await getDatabase()).delete("documents", id);
}

/**
 * Bütün yerel veriyi siler. Verinin tamamen kullanıcıda durduğunu söyleyen bir
 * uygulamada, o veriyi tek adımda geri alınamaz biçimde silebilmek gerçek bir
 * özelliktir; ortak kullanılan bir bilgisayarda tek çıkış yolu budur.
 */
export async function clearAllLocalData() {
  const database = await getDatabase();
  await Promise.all([database.clear("documents"), database.clear("profiles")]);
}

/** Kayıtlı profiller, en yeni önce. Şema doğrulamasından geçemeyenler atlanır. */
export async function listProfiles(): Promise<ProfileRecord[]> {
  const database = await getDatabase();
  const records = await database.getAllFromIndex("profiles", "by-updated");
  return records
    .toReversed()
    .map((record) => profileRecordSchema.safeParse(record))
    .filter((parsed) => parsed.success)
    .map((parsed) => parsed.data as ProfileRecord);
}

export async function getProfile(id: string): Promise<ProfileRecord | null> {
  const record = await (await getDatabase()).get("profiles", id);
  if (!record) return null;
  const parsed = profileRecordSchema.safeParse(record);
  return parsed.success ? (parsed.data as ProfileRecord) : null;
}

export async function saveProfile(profile: ProfileRecord): Promise<ProfileRecord> {
  const next = { ...profile, updatedAt: new Date().toISOString() };
  const parsed = profileRecordSchema.safeParse(next);
  if (!parsed.success) {
    throw new Error("Profil güvenli biçimde kaydedilemedi; bazı alanlar izin verilen sınırları aşıyor.");
  }
  await (await getDatabase()).put("profiles", parsed.data as ProfileRecord);
  return parsed.data as ProfileRecord;
}

export async function deleteProfile(id: string) {
  await (await getDatabase()).delete("profiles", id);
}
