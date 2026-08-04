import { blockContentLines } from "@/lib/blocks";
import { hasPortrait, type ResumeDocument } from "@/types/resume";

/**
 * Sihirbaz taslağı hiç doldurulmamış mı?
 *
 * "Sihirbazı başlat" düğmesi belgeyi anında oluşturuyor. Kullanıcı vazgeçip
 * çıktığında geriye adsız, içeriksiz bir taslak kalıyor ve liste zamanla bu
 * taslaklarla doluyor.
 *
 * Ölçüt bilerek dar: yalnızca *tamamlanmamış* sihirbaz taslakları ve içinde
 * kullanıcının yazdığı tek bir karakter, tek bir fotoğraf bile bulunmayanlar.
 * Silinen şey geri gelmediği için "muhtemelen gereksiz" yetmez; hiçbir şey
 * kaybolmayacağından emin olmak gerekir. Şablonla kurulan belgeler sihirbaz
 * taslağı olmadığı için bu tanımın tamamen dışındadır.
 */
export function isEmptyDraft(document: ResumeDocument) {
  if (!document.wizard || document.wizard.completed) return false;
  if (hasPortrait(document.header.photo)) return false;

  const values = [
    document.targetRole,
    document.jobDescription,
    document.header.fullName,
    document.header.headline,
    ...document.header.fields.map((field) => field.value),
    ...document.blocks.flatMap(blockContentLines),
  ];
  return values.every((value) => !value.trim());
}

/**
 * Yeniden kullanılabilecek boş taslağı seçer. Sihirbaz yeniden başlatıldığında
 * yeni bir kayıt açmak yerine bu taslağa dönülür; birikmenin asıl kaynağı budur.
 */
export function findReusableDraft(documents: readonly ResumeDocument[]) {
  return documents.find(isEmptyDraft) ?? null;
}

/** Temizlenebilecek boş taslakların kimlikleri. */
export function emptyDraftIds(documents: readonly ResumeDocument[]) {
  return documents.filter(isEmptyDraft).map((document) => document.id);
}
