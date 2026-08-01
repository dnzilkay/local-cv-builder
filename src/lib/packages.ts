import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { createBlock, uid } from "@/lib/blocks";
import { migrateDocument } from "@/lib/migrate";
import { templatePackageSchema } from "@/lib/resume-schema";
import type {
  ProjectManifest,
  ResumeDocument,
  TemplateManifest,
  TemplatePackage,
} from "@/types/resume";

const MAX_ARCHIVE_BYTES = 10 * 1024 * 1024;
const MAX_FILE_COUNT = 16;

function assertSafeArchive(files: Record<string, Uint8Array>, allowed: string[]) {
  const entries = Object.entries(files);
  if (entries.length > MAX_FILE_COUNT) throw new Error("Arşivde çok fazla dosya var.");
  let totalBytes = 0;
  for (const [path, content] of entries) {
    totalBytes += content.byteLength;
    // Dizin dışına çıkma denemeleri ve beklenmeyen girdiler açılmadan reddedilir.
    if (
      path.startsWith("/") ||
      path.includes("..") ||
      path.includes("\\") ||
      !allowed.includes(path) ||
      content.byteLength > MAX_ARCHIVE_BYTES
    ) {
      throw new Error(`Güvenli olmayan arşiv girdisi: ${path}`);
    }
  }
  if (totalBytes > MAX_ARCHIVE_BYTES) throw new Error("Arşiv boyut sınırını aşıyor.");
}

const PROJECT_FILES = ["manifest.json", "resume.json"];
const TEMPLATE_FILES = ["manifest.json", "template.json"];

export function exportProject(document: ResumeDocument) {
  const manifest: ProjectManifest = {
    format: "localcv-project",
    version: 2,
    documentId: document.id,
    exportedAt: new Date().toISOString(),
  };
  return zipSync(
    {
      "manifest.json": strToU8(JSON.stringify(manifest, null, 2)),
      "resume.json": strToU8(JSON.stringify(document, null, 2)),
    },
    { level: 6 },
  );
}

export function importProject(bytes: Uint8Array): ResumeDocument {
  if (bytes.byteLength > MAX_ARCHIVE_BYTES) throw new Error("Proje arşivi çok büyük.");
  const files = unzipSync(bytes);
  assertSafeArchive(files, PROJECT_FILES);
  if (!files["manifest.json"] || !files["resume.json"]) throw new Error("Proje dosyaları eksik.");

  const manifest = JSON.parse(strFromU8(files["manifest.json"])) as ProjectManifest;
  if (manifest.format !== "localcv-project") throw new Error("Desteklenmeyen proje biçimi.");

  // Eski sürümle alınmış yedekler de içe aktarılabilsin diye migration'dan geçirilir.
  const document = migrateDocument(JSON.parse(strFromU8(files["resume.json"])));
  if (!document) throw new Error("Proje dosyası doğrulanamadı.");
  return document;
}

/** Şablon = tema, sayfa düzeni ve blok iskeleti. Kişisel içerik taşımaz. */
export function createTemplateFromDocument(document: ResumeDocument, name: string): TemplatePackage {
  return {
    id: uid(),
    name,
    theme: { ...document.theme },
    page: { ...document.page, margins: { ...document.page.margins } },
    header: {
      align: document.header.align,
      nameSizeDelta: document.header.nameSizeDelta,
      showHeadline: document.header.showHeadline,
      separator: document.header.separator,
      // Şablon portrenin yerleşimini taşır, görselin kendisini değil.
      photo: document.header.photo
        ? {
            shape: document.header.photo.shape,
            size: document.header.photo.size,
            position: document.header.photo.position,
          }
        : null,
      fields: document.header.fields.map((field) => ({ ...field, value: "", href: "" })),
    },
    blockOutline: document.blocks.map((block) => ({
      title: block.title,
      column: block.column,
      style: { ...block.style },
      kind: block.content.kind,
    })),
  };
}

export function exportTemplate(template: TemplatePackage) {
  const manifest: TemplateManifest = {
    format: "localcv-template",
    version: 2,
    id: template.id,
    name: template.name,
  };
  return zipSync(
    {
      "manifest.json": strToU8(JSON.stringify(manifest, null, 2)),
      "template.json": strToU8(JSON.stringify(template, null, 2)),
    },
    { level: 6 },
  );
}

export function importTemplate(bytes: Uint8Array): TemplatePackage {
  if (bytes.byteLength > MAX_ARCHIVE_BYTES) throw new Error("Şablon arşivi çok büyük.");
  const files = unzipSync(bytes);
  assertSafeArchive(files, TEMPLATE_FILES);
  if (!files["manifest.json"] || !files["template.json"]) throw new Error("Şablon dosyaları eksik.");

  const manifest = JSON.parse(strFromU8(files["manifest.json"])) as TemplateManifest;
  if (manifest.format !== "localcv-template" || manifest.version !== 2) {
    throw new Error("Desteklenmeyen şablon biçimi.");
  }
  return templatePackageSchema.parse(JSON.parse(strFromU8(files["template.json"])));
}

/**
 * Şablonu belgeye uygular. Mevcut içerik korunur: iskeletteki bir başlık belgede
 * yoksa boş blok olarak eklenir, fazladan bloklar silinmez.
 */
export function applyTemplate(document: ResumeDocument, template: TemplatePackage): ResumeDocument {
  const remaining = [...document.blocks];
  const blocks = template.blockOutline.map((outline) => {
    const matchIndex = remaining.findIndex(
      (block) => block.content.kind === outline.kind && block.title === outline.title,
    );
    const fallbackIndex =
      matchIndex >= 0 ? matchIndex : remaining.findIndex((block) => block.content.kind === outline.kind);
    if (fallbackIndex >= 0) {
      const [existing] = remaining.splice(fallbackIndex, 1);
      return { ...existing, title: outline.title, column: outline.column, style: { ...outline.style } };
    }
    const created = createBlock(outline.kind, outline.title, outline.column);
    created.style = { ...outline.style };
    return created;
  });

  /**
   * İskelette karşılığı olmayan bloklar silinmez, sona eklenir. İki sütunlu bir
   * şablonda bunlar `full` kalırsa yerleşim motoru onları sütunlardan önce, yani
   * belgenin en başına akıtır; bu yüzden ana sütuna alınırlar.
   */
  const leftover =
    template.page.columns === 2
      ? remaining.map((block) =>
          block.column === "full" ? { ...block, column: "main" as const } : block,
        )
      : remaining;

  return {
    ...document,
    theme: { ...template.theme },
    page: { ...template.page, margins: { ...template.page.margins } },
    header: {
      ...document.header,
      align: template.header.align,
      nameSizeDelta: template.header.nameSizeDelta,
      showHeadline: template.header.showHeadline,
      separator: template.header.separator,
      // Şablon portre yerleşimi öneriyorsa uygulanır; yüklenmiş görsel hiçbir
      // durumda silinmez, kaldırma kararı kullanıcıya bırakılır.
      photo:
        document.header.photo && template.header.photo
          ? { ...document.header.photo, ...template.header.photo }
          : document.header.photo,
    },
    blocks: [...blocks, ...leftover],
  };
}

export function downloadBytes(bytes: Uint8Array, filename: string, type = "application/octet-stream") {
  const blob = new Blob([bytes as BlobPart], { type });
  const url = URL.createObjectURL(blob);
  const anchor = window.document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
