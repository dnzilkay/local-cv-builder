"use client";

import { useMemo } from "react";
import { DocumentThumbnail } from "@/components/preview/DocumentThumbnail";
import { applyTemplate } from "@/lib/packages";
import { createPersonaDocument } from "@/lib/templates/persona";
import { shouldUseDocumentForTemplatePreview } from "@/lib/template-preview";
import type { Locale, ResumeDocument, TemplatePackage } from "@/types/resume";

/**
 * Şablon kartındaki önizleme: ortak persona şablona uygulanır ve gerçek belge
 * bileşenleriyle çizilir. Böylece kartlar arasındaki fark tipografiden ve düzenden
 * gelir, içerik farkından değil — her kartta aynı kişi görünür.
 */
/**
 * Personayı şablona uygular. Küçük kart görüntüsü ile büyütülmüş önizleme aynı
 * belgeyi kullanır; ikisi arasında fark olsaydı büyütmek yanıltıcı olurdu.
 */
export function personaForTemplate(template: TemplatePackage, locale: Locale) {
  const persona = createPersonaDocument(locale);
  stabilizePersonaIds(persona);
  // Portre yalnızca şablon öngörüyorsa gösterilir; `applyTemplate` yüklenmiş bir
  // görseli asla silmediği için bu kararı önizleme tarafında vermek gerekir.
  if (!template.header.photo) persona.header.photo = null;
  return applyTemplate(persona, template);
}

/**
 * Galeri örneği sunucuda ve istemcide yeniden oluşturulur. Rastgele kimlikler
 * DOM'daki `data-atom-id` değerlerini değiştirip hydration uyarısına yol açar;
 * örnek içerik sabit olduğundan önizlemeye özel kimlikler de sabit olabilir.
 */
function stabilizePersonaIds(document: ResumeDocument) {
  document.id = `template-persona-${document.locale}`;
  document.header.fields.forEach((field, index) => {
    field.id = `template-contact-${index}`;
  });
  document.blocks.forEach((block, blockIndex) => {
    block.id = `template-block-${blockIndex}`;
    switch (block.content.kind) {
      case "timeline":
        block.content.items.forEach((item, itemIndex) => {
          item.id = `template-block-${blockIndex}-timeline-${itemIndex}`;
        });
        break;
      case "tags":
        block.content.groups.forEach((group, groupIndex) => {
          group.id = `template-block-${blockIndex}-tags-${groupIndex}`;
        });
        break;
      case "pairs":
        block.content.pairs.forEach((pair, pairIndex) => {
          pair.id = `template-block-${blockIndex}-pairs-${pairIndex}`;
        });
        break;
      case "bullets":
        block.content.bullets.forEach((bullet, bulletIndex) => {
          bullet.id = `template-block-${blockIndex}-bullet-${bulletIndex}`;
        });
        break;
      case "achievements":
        block.content.items.forEach((item, itemIndex) => {
          item.id = `template-block-${blockIndex}-achievement-${itemIndex}`;
        });
        break;
      case "text":
        break;
    }
  });
}

export function documentForTemplate(
  template: TemplatePackage,
  locale: Locale,
  sourceDocument?: ResumeDocument,
) {
  if (sourceDocument && shouldUseDocumentForTemplatePreview(sourceDocument)) {
    const doc = applyTemplate(sourceDocument, template);
    if (template.header.photo && !doc.header.photo?.dataUrl) {
      const persona = createPersonaDocument(locale);
      if (persona.header.photo?.dataUrl) {
        doc.header.photo = {
          ...template.header.photo,
          dataUrl: persona.header.photo.dataUrl,
        };
      }
    }
    return doc;
  }
  return personaForTemplate(template, locale);
}

export function TemplatePreview({
  template,
  locale,
  width,
  sourceDocument,
}: {
  template: TemplatePackage;
  locale: Locale;
  /** Kartın piksel genişliği; sayfa bu genişliğe ölçeklenir. */
  width: number;
  sourceDocument?: ResumeDocument;
}) {
  const document = useMemo(
    () => documentForTemplate(template, locale, sourceDocument),
    [locale, sourceDocument, template],
  );

  /*
   * Kart tam sayfa oranında çizilir. Daha kısa bir kesit, büyütülmüş önizlemeyle
   * arasındaki farkı görünür kılıyordu: kullanıcı kartta gördüğü çerçeveyle
   * açtığında karşılaştığı sayfayı eşleştiremiyordu.
   */
  return <DocumentThumbnail document={document} width={width} heightRatio={1} />;
}
