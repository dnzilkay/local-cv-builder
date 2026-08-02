import type { ResumeDocument, TemplatePackage } from "@/types/resume";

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
