import type { ResumeDocument, TemplatePackage } from "@/types/resume";

/**
 * Şablonu belgeye uygular. Mevcut blokların içeriği ve sırası korunur;
 * şablon yalnızca görünümü ve her blok için başlangıç sütununu belirler.
 */
export function applyTemplate(document: ResumeDocument, template: TemplatePackage): ResumeDocument {
  const unusedOutlines = [...template.blockOutline];
  const blocks = document.blocks.map((block) => {
    const exactIndex = unusedOutlines.findIndex(
      (outline) => outline.kind === block.content.kind && outline.title === block.title,
    );
    const fallbackIndex =
      exactIndex >= 0
        ? exactIndex
        : unusedOutlines.findIndex((outline) => outline.kind === block.content.kind);
    const outline = fallbackIndex >= 0 ? unusedOutlines.splice(fallbackIndex, 1)[0] : null;
    const fallbackColumn =
      template.page.columns === 1
        ? "full"
        : block.content.kind === "tags" || block.content.kind === "pairs" || block.content.kind === "bullets"
          ? "side"
          : "main";

    return {
      ...block,
      column: outline?.column ?? fallbackColumn,
      style: outline ? { ...outline.style } : { ...block.style },
    };
  });

  return {
    ...document,
    theme: { ...template.theme },
    page: { ...template.page, margins: { ...template.page.margins } },
    header: {
      ...document.header,
      align: template.header.align,
      nameSizeDelta: template.header.nameSizeDelta,
      showHeadline: template.header.showHeadline,
      headlineLayout: template.header.headlineLayout,
      showContactIcons: template.header.showContactIcons,
      separator: template.header.separator,
      column: template.header.column,
      /*
       * Şablonun portre yerleşimi, henüz fotoğraf yüklenmemiş olsa bile belgeye
       * yazılır: kullanıcı sonradan fotoğrafını eklediğinde şablonun tasarladığı
       * şekil ve ölçüde görünür. Yüklenmiş bir görsel hiçbir durumda silinmez;
       * kaldırma kararı kullanıcıya aittir.
       */
      photo: template.header.photo
        ? { dataUrl: document.header.photo?.dataUrl ?? null, ...template.header.photo }
        : document.header.photo,
    },
    blocks,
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
