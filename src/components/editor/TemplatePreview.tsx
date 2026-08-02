"use client";

import { useMemo } from "react";
import { DocumentThumbnail } from "@/components/preview/DocumentThumbnail";
import { applyTemplate } from "@/lib/packages";
import { createPersonaDocument } from "@/lib/templates/persona";
import type { Locale, TemplatePackage } from "@/types/resume";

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
  // Portre yalnızca şablon öngörüyorsa gösterilir; `applyTemplate` yüklenmiş bir
  // görseli asla silmediği için bu kararı önizleme tarafında vermek gerekir.
  if (!template.header.photo) persona.header.photo = null;
  return applyTemplate(persona, template);
}

export function TemplatePreview({
  template,
  locale,
  width,
}: {
  template: TemplatePackage;
  locale: Locale;
  /** Kartın piksel genişliği; sayfa bu genişliğe ölçeklenir. */
  width: number;
}) {
  const document = useMemo(() => personaForTemplate(template, locale), [locale, template]);

  return <DocumentThumbnail document={document} width={width} />;
}
