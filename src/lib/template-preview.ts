import type { ResumeDocument } from "@/types/resume";

export function templatePreviewSignalCount(document: ResumeDocument) {
  const visibleBlocks = document.blocks.filter((block) => block.visible);
  const timelines = visibleBlocks.flatMap((block) => block.content.kind === "timeline" ? block.content.items : []);
  const highlights = timelines.flatMap((item) => item.highlights).filter((line) => line.trim());
  const summaryLength = visibleBlocks
    .filter((block) => block.content.kind === "text")
    .reduce((total, block) => total + (block.content.kind === "text" ? block.content.text.trim().length : 0), 0);

  return [
    Boolean(document.header.fullName.trim()),
    document.header.fields.some((field) => field.visible && field.value.trim()),
    timelines.some((item) => item.title.trim() && item.organization.trim()),
    highlights.length >= 3,
    summaryLength >= 80,
  ].filter(Boolean).length;
}

export function shouldUseDocumentForTemplatePreview(document: ResumeDocument) {
  return templatePreviewSignalCount(document) >= 3;
}

/** Ölçüm önbelleği, yerleşimi etkileyen belge içeriği değiştiğinde yenilenir. */
export function templatePreviewDocumentKey(document: ResumeDocument) {
  const source = JSON.stringify([document.header, document.blocks]);
  let hash = 5381;
  for (let index = 0; index < source.length; index += 1) hash = ((hash << 5) + hash) ^ source.charCodeAt(index);
  return `${document.id}:${source.length}:${hash >>> 0}`;
}

