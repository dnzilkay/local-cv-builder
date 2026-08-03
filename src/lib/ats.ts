import { blockText } from "@/lib/blocks";
import { extractPostingSkills, extractPostingSkillsRanked } from "@/lib/skills";
import { normalizeText, tokenize } from "@/lib/text";
import { hasPortrait, type AtsIssue, type AtsResult, type Locale, type ResumeDocument } from "@/types/resume";

export { normalizeText, tokenize } from "@/lib/text";

export function getDocumentText(document: ResumeDocument) {
  const header = [
    document.header.fullName,
    document.header.headline,
    ...document.header.fields.filter((field) => field.visible).map((field) => field.value),
  ];
  const blocks = document.blocks.filter((block) => block.visible).map(blockText);
  return [...header, ...blocks].filter(Boolean).join("\n");
}

function issue(issues: AtsIssue[], value: Omit<AtsIssue, "id">) {
  issues.push({ ...value, id: `${value.category}-${issues.length + 1}` });
}

const pick = (locale: Locale, tr: string, en: string) => (locale === "tr" ? tr : en);
export type PdfVerificationStatus = "unverified" | "verified" | "stale";

/**
 * Puan bir işe alım garantisi değildir; belgenin makine tarafından ne kadar güvenilir
 * okunduğunu ve içerik sinyallerinin gücünü ölçer. Her kalem açıklanabilir olsun diye
 * kontroller ayrı ayrı raporlanır.
 */
export function calculateAts(
  document: ResumeDocument,
  extractedPdfText = "",
  jobDescription = document.jobDescription,
  pdfStatus: PdfVerificationStatus = extractedPdfText ? "verified" : "unverified",
): AtsResult {
  const issues: AtsIssue[] = [];
  const locale = document.locale;
  const sourceText = getDocumentText(document);
  const normalizedSource = normalizeText(sourceText);
  const pdfText = normalizeText(extractedPdfText);
  const hasPdf = pdfText.length > 0;

  // 1) Ayrıştırılabilirlik: üretilen PDF'ten okunan metin, belgedeki metinle örtüşüyor mu?
  let parseability = 0;
  if (!hasPdf) {
    issue(issues, {
      level: "warning",
      category: "parseability",
      message:
        pdfStatus === "stale"
          ? pick(locale, "CV, son PDF doğrulamasından sonra değişti.", "The resume changed after its last PDF verification.")
          : pick(locale, "PDF henüz doğrulanmadı.", "The PDF has not been verified yet."),
      suggestion:
        pdfStatus === "stale"
          ? pick(locale, "Güncel içerikle yeniden PDF doğrulaması yap.", "Verify the PDF again with the current content.")
          : pick(locale, "PDF doğrulaması metin katmanının gerçekten okunabildiğini ölçer.", "PDF verification measures whether the text layer can actually be read."),
    });
  } else {
    parseability += 25;
    const name = normalizeText(document.header.fullName);
    if (name && pdfText.includes(name)) {
      parseability += 25;
    } else if (name) {
      issue(issues, {
        level: "error",
        category: "parseability",
        message: pick(locale, "Ad soyad PDF metninde bulunamadı.", "Full name was not found in the PDF text."),
      });
    }

    const headings = document.blocks
      .filter((block) => block.visible && block.title.trim() && block.style.headingVisible !== false)
      .map((block) => normalizeText(block.title));
    const headingHits = headings.filter((heading) => pdfText.includes(heading)).length;
    parseability += headings.length ? Math.round((headingHits / headings.length) * 25) : 25;
    if (headings.length && headingHits < headings.length) {
      issue(issues, {
        level: "warning",
        category: "parseability",
        message: pick(
          locale,
          `${headings.length - headingHits} bölüm başlığı PDF metninde okunamadı.`,
          `${headings.length - headingHits} section headings could not be read from the PDF.`,
        ),
      });
    }

    const sourceTokens = tokenize(normalizedSource, locale);
    const pdfTokens = new Set(tokenize(pdfText, locale));
    const coverage = sourceTokens.length
      ? sourceTokens.filter((token) => pdfTokens.has(token)).length / sourceTokens.length
      : 0;
    parseability += Math.round(coverage * 25);
    if (coverage < 0.9) {
      issue(issues, {
        level: "warning",
        category: "parseability",
        message: pick(
          locale,
          `Belgedeki kelimelerin %${Math.round(coverage * 100)}’i PDF metninde bulundu.`,
          `${Math.round(coverage * 100)}% of the document's words were found in the PDF text.`,
        ),
      });
    }
  }
  parseability = Math.min(100, parseability);

  // 2) Yerleşim riskleri: metin sırası ve okunabilirlik.
  if (document.page.columns === 2) {
    issue(issues, {
      level: "warning",
      category: "layout",
      message: pick(
        locale,
        "İki sütunlu düzen kullanılıyor.",
        "The layout uses two columns.",
      ),
      suggestion: pick(
        locale,
        "Bazı ATS sistemleri sütunları yanlış sırada okuyabilir; kritik başvurularda tek sütun daha güvenlidir.",
        "Some ATS parsers read columns out of order; a single column is safer for critical applications.",
      ),
    });
  }
  if (hasPortrait(document.header.photo)) {
    issue(issues, {
      level: "warning",
      category: "layout",
      message: pick(locale, "Belgede portre fotoğrafı var.", "The document includes a portrait photo."),
      suggestion: pick(
        locale,
        "Türkiye ve kıta Avrupası başvurularında olağan; ABD, Kanada ve İngiltere'de ayrımcılık kaygısıyla istenmez ve bazı sistemler görselli belgeleri farklı işler. Bu pazarlara başvururken fotoğrafsız bir kopya çıkarmak güvenlidir.",
        "Common in Türkiye and continental Europe; discouraged in the US, Canada and the UK, where some systems also handle documents with images differently. Keep a photo-free copy for those markets.",
      ),
    });
  }
  if (document.theme.baseFontSize < 9) {
    issue(issues, {
      level: "warning",
      category: "layout",
      message: pick(locale, "Gövde yazısı 9 pt’nin altında.", "Body text is below 9 pt."),
      suggestion: pick(
        locale,
        "Baskıda ve ekranda okunabilirlik için 9–11 pt aralığı önerilir.",
        "9–11 pt keeps the document readable in print and on screen.",
      ),
    });
  }

  // 3) İçerik kalitesi.
  const visibleBlocks = document.blocks.filter((block) => block.visible);
  const timelineItems = visibleBlocks.flatMap((block) =>
    block.content.kind === "timeline" ? block.content.items : [],
  );
  const allHighlights = timelineItems.flatMap((item) => item.highlights.filter((line) => line.trim()));
  const contactValues = document.header.fields.filter((field) => field.visible && field.value.trim());
  const hasEmail = contactValues.some((field) => field.value.includes("@"));
  const hasPhone = contactValues.some((field) => /\d{6,}/.test(field.value.replace(/\D/g, "")));
  const summaryLength = visibleBlocks
    .filter((block) => block.content.kind === "text")
    .reduce((sum, block) => sum + (block.content.kind === "text" ? block.content.text.trim().length : 0), 0);

  const contentChecks = [
    Boolean(document.header.fullName.trim()),
    hasEmail && hasPhone,
    summaryLength >= 120,
    timelineItems.length > 0,
    allHighlights.length >= 3,
    allHighlights.some((line) => /\d|%/.test(line)),
    timelineItems.every((item) => Boolean(item.startDate.trim())),
    normalizedSource.length >= 500 && normalizedSource.length <= 9_000,
  ];
  const content = Math.round((contentChecks.filter(Boolean).length / contentChecks.length) * 100);

  if (!contentChecks[1]) {
    issue(issues, {
      level: "error",
      category: "content",
      message: pick(locale, "E-posta veya telefon eksik.", "Email or phone number is missing."),
    });
  }
  if (!contentChecks[2]) {
    issue(issues, {
      level: "warning",
      category: "content",
      message: pick(locale, "Özet metni kısa veya yok.", "The summary is short or missing."),
      suggestion: pick(
        locale,
        "2–3 sonuç odaklı cümle, ilk okumada hedefini netleştirir.",
        "Two or three outcome-focused sentences clarify your target role.",
      ),
    });
  }
  if (!contentChecks[5]) {
    issue(issues, {
      level: "warning",
      category: "content",
      message: pick(locale, "Ölçülebilir başarı bulunamadı.", "No measurable achievement was found."),
      suggestion: pick(
        locale,
        "En az bir maddeye sayı, oran veya etki ekle.",
        "Add a number, rate, or impact to at least one bullet.",
      ),
    });
  }
  if (!contentChecks[6] && timelineItems.length > 0) {
    issue(issues, {
      level: "warning",
      category: "content",
      message: pick(locale, "Bazı kayıtlarda başlangıç tarihi yok.", "Some entries have no start date."),
    });
  }

  // 4) İlan eşleşmesi. İki taraf da aynı sözlükten geçer: ilanda "Jetpack Compose"
  // yazarken CV'de "Compose" yazması ya da Türkçe ekler eşleşmeyi bozmasın.
  //
  // Puan, eşleşen terim *sayısı* değil ağırlıklı kapsama: ilanın defalarca
  // tekrarladığı çekirdek yetkinliği tutturmak, tek kez geçen bir yan aracı
  // kaçırmaktan daha belirleyicidir.
  const jobSkills = extractPostingSkillsRanked(jobDescription, document.targetRole);
  const resumeSkills = new Set(extractPostingSkills(sourceText));
  const matchedKeywords = jobSkills.filter((skill) => resumeSkills.has(skill.label)).map((skill) => skill.label);
  const missingKeywords = jobSkills.filter((skill) => !resumeSkills.has(skill.label)).map((skill) => skill.label);
  const totalWeight = jobSkills.reduce((sum, skill) => sum + skill.weight, 0);
  const coveredWeight = jobSkills
    .filter((skill) => resumeSkills.has(skill.label))
    .reduce((sum, skill) => sum + skill.weight, 0);
  const match = totalWeight ? Math.round((coveredWeight / totalWeight) * 100) : 0;
  if (!jobSkills.length && jobDescription.trim()) {
    issue(issues, {
      level: "warning",
      category: "match",
      message: pick(
        locale,
        "İlandan tanınan bir yetkinlik çıkarılamadı.",
        "No known skill could be extracted from the posting.",
      ),
      suggestion: pick(
        locale,
        "İlanın gereksinim bölümünü de yapıştırdığından emin ol.",
        "Make sure you pasted the requirements section of the posting.",
      ),
    });
  }
  if (!jobDescription.trim()) {
    issue(issues, {
      level: "warning",
      category: "match",
      message: pick(locale, "İş ilanı metni eklenmedi.", "No job description was added."),
      suggestion: pick(
        locale,
        "Hedef ilanı yapıştırarak eksik anahtar ifadeleri gör.",
        "Paste the target posting to see which key phrases are missing.",
      ),
    });
  }

  const overall = Math.round(parseability * 0.4 + content * 0.25 + match * 0.35);
  return {
    overall,
    parseability,
    content,
    match,
    matchedKeywords: matchedKeywords.slice(0, 40),
    missingKeywords: missingKeywords.slice(0, 40),
    issues,
  };
}
