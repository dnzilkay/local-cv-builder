"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Globe2, Mail, MapPin, Phone, type LucideIcon } from "lucide-react";
import { TemplateGallery } from "@/components/editor/TemplateGallery";
import {
  analyzeResumeText,
  extractResumeFileText,
  reviewResumeImportDocument,
  type ResumeImportAnalysis,
  type ResumeImportFieldIssue,
  type ResumeImportWarning,
} from "@/lib/resume-import";
import { uid } from "@/lib/blocks";
import { contactIconKind, type ContactIconKind, type GenericIconKind } from "@/lib/contact";
import { BRAND_ICONS, isBrandIconKind, type BrandIconKind } from "@/lib/contact-icons";
import { applyTemplate } from "@/lib/packages";
import { builtInTemplates } from "@/lib/templates/presets";
import type { Locale, ResumeBlock, ResumeDocument, TimelineItem } from "@/types/resume";

/**
 * Sunucusuz CV aktarımı: seçilen PDF/düz metin dosyası tarayıcıda okunur, kurallı ayrıştırma
 * sonucu kullanıcıya gösterilir ve ancak onaydan sonra profil + CV oluşturulur.
 * Dış servis, istem kopyalama veya model çıktısı yoktur.
 */
export function ResumeImportDialog({
  locale,
  onClose,
  onImport,
}: {
  locale: Locale;
  onClose: () => void;
  onImport: (document: ResumeDocument) => Promise<void>;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const text = importText[locale];
  const templates = useMemo(() => builtInTemplates(locale), [locale]);
  const [step, setStep] = useState<"source" | "review" | "template">("source");
  const [sourceLabel, setSourceLabel] = useState("");
  const [reading, setReading] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [analysis, setAnalysis] = useState<ResumeImportAnalysis | null>(null);
  const [draft, setDraft] = useState<ResumeDocument | null>(null);
  const [selectedBlocks, setSelectedBlocks] = useState<Set<string>>(new Set());
  const [selectedTemplateId, setSelectedTemplateId] = useState(templates[0]?.id ?? "");
  const selectedTemplate = templates.find((template) => template.id === selectedTemplateId) ?? templates[0] ?? null;
  const previewDocument = draft ? prepareImportedDocument(draft, selectedBlocks, locale) : undefined;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  async function readFile(file: File | undefined) {
    if (!file || reading || pending) return;
    setReading(true);
    setError("");
    try {
      const extracted = await extractResumeFileText(file, locale);
      prepareReview(extracted, file.name);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : text.readFailed);
    } finally {
      setReading(false);
    }
  }

  function prepareReview(nextSource: string, label: string) {
    try {
      const next = analyzeResumeText(nextSource, locale);
      setSourceLabel(label);
      setAnalysis(next);
      setDraft(next.document);
      setSelectedBlocks(new Set(next.document.blocks.map((block) => block.id)));
      setSelectedTemplateId(templates[0]?.id ?? "");
      setError("");
      setStep("review");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : text.readFailed);
    }
  }

  async function submit() {
    if (!draft || pending || selectedBlocks.size === 0) return;
    setPending(true);
    setError("");
    try {
      const importedDocument = prepareImportedDocument(draft, selectedBlocks, locale);
      const document = selectedTemplate ? applyTemplate(importedDocument, selectedTemplate) : importedDocument;
      await onImport(document);
    } catch (caught) {
      setError(locale === "tr" && caught instanceof Error ? caught.message : text.importFailed);
      setPending(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="variant-dialog resume-import-dialog"
      data-step={step}
      aria-labelledby="resume-import-title"
      aria-describedby="resume-import-description"
      onCancel={(event) => {
        if (pending || reading) event.preventDefault();
        else onClose();
      }}
    >
      <div className="variant-dialog-form">
        <div className="variant-dialog-heading">
          <div>
            <span>{text.eyebrow}</span>
            <h2 id="resume-import-title">{text.title}</h2>
          </div>
          <button type="button" className="icon-button" aria-label={text.close} onClick={onClose} disabled={pending || reading}>
            ×
          </button>
        </div>

        <ol className="import-stepper" aria-label={text.progress}>
          <li className={step === "source" ? "active" : "done"}>
            <b>{step === "source" ? "1" : "✓"}</b>
            {text.sourceStep}
          </li>
          <li className={step === "review" ? "active" : step === "template" ? "done" : ""}>
            <b>{step === "template" ? "✓" : "2"}</b>
            {text.reviewStep}
          </li>
          {templates.length > 0 && (
            <li className={step === "template" ? "active" : ""}>
              <b>3</b>
              {text.templateStep}
            </li>
          )}
        </ol>

        {step === "source" ? (
          <div className="resume-import-step">
            <p id="resume-import-description" className="resume-import-lead">{text.sourceBody}</p>
            <input
              ref={fileInputRef}
              type="file"
              hidden
              accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
              onChange={(event) => {
                void readFile(event.currentTarget.files?.[0]);
                event.currentTarget.value = "";
              }}
            />
            <button type="button" className="resume-import-dropzone" onClick={() => fileInputRef.current?.click()} disabled={reading}>
              <strong>{reading ? text.reading : text.chooseFile}</strong>
              <span>{text.fileTypes}</span>
            </button>

            {error && <p className="variant-dialog-error" role="alert">{error}</p>}
            <p className="variant-dialog-note">{text.privacy}</p>
            <div className="variant-dialog-actions">
              <button type="button" className="secondary-button" onClick={onClose}>{text.cancel}</button>
            </div>
          </div>
        ) : step === "review" ? (
          <div className="resume-import-step">
            <p id="resume-import-description" className="resume-import-lead">
              {text.reviewBody} {sourceLabel && <strong>{sourceLabel}</strong>}
            </p>

            {analysis && draft && (
              <ImportSummary
                analysis={analysis}
                document={draft}
                locale={locale}
                selectedBlocks={selectedBlocks}
                onDocument={setDraft}
                onToggleBlock={(blockId) => setSelectedBlocks((current) => {
                  const next = new Set(current);
                  if (next.has(blockId)) next.delete(blockId);
                  else next.add(blockId);
                  return next;
                })}
              />
            )}

            {error && <p className="variant-dialog-error" role="alert">{error}</p>}
            <p className="variant-dialog-note">{text.reviewNote}</p>
            <div className="variant-dialog-actions">
              <button type="button" className="secondary-button" onClick={() => setStep("source")} disabled={pending}>
                {text.back}
              </button>
              <button
                type="button"
                className="primary-button"
                onClick={() => templates.length > 0 ? setStep("template") : void submit()}
                disabled={!draft || selectedBlocks.size === 0 || pending}
              >
                {pending ? text.importing : templates.length > 0 ? text.continueToTemplate : text.import}
              </button>
            </div>
          </div>
        ) : (
          <div className="resume-import-step resume-import-template-step">
            <p id="resume-import-description" className="resume-import-lead">{text.templateBody}</p>

            {previewDocument && (
              <TemplateGallery
                locale={locale}
                activeName={selectedTemplate?.name}
                actionLabel={text.selectTemplate}
                onApply={(template) => setSelectedTemplateId(template.id)}
                previewWidth={190}
                sourceDocument={previewDocument}
                initialPhotoFilter={selectedTemplate?.header.photo ? "with" : "without"}
                compact
                templates={templates}
              />
            )}

            {error && <p className="variant-dialog-error" role="alert">{error}</p>}
            <div className="variant-dialog-actions">
              <button type="button" className="secondary-button" onClick={() => {
                setError("");
                setStep("review");
              }} disabled={pending}>
                {text.back}
              </button>
              <button type="button" className="primary-button" onClick={() => void submit()} disabled={!draft || !selectedTemplate || selectedBlocks.size === 0 || pending}>
                {pending ? text.importing : text.import}
              </button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}

function ImportSummary({
  analysis,
  document,
  locale,
  selectedBlocks,
  onDocument,
  onToggleBlock,
}: {
  analysis: ResumeImportAnalysis;
  document: ResumeDocument;
  locale: Locale;
  selectedBlocks: Set<string>;
  onDocument: (document: ResumeDocument) => void;
  onToggleBlock: (blockId: string) => void;
}) {
  const text = importText[locale];
  const review = reviewResumeImportDocument(document);

  function updateHeader(patch: Partial<ResumeDocument["header"]>) {
    onDocument({ ...document, header: { ...document.header, ...patch } });
  }

  function updateBlock(blockId: string, update: (block: ResumeBlock) => ResumeBlock) {
    onDocument({
      ...document,
      blocks: document.blocks.map((block) => block.id === blockId ? update(block) : block),
    });
  }

  return (
    <div className="resume-import-summary">
      <dl>
        <div><dt>{text.sections}</dt><dd>{selectedBlocks.size} / {document.blocks.length}</dd></div>
        <div><dt>{text.contacts}</dt><dd>{document.header.fields.length}</dd></div>
        <div><dt>{text.lines}</dt><dd>{analysis.lineCount}</dd></div>
        <div><dt>{text.reviewIssues}</dt><dd>{text.issueCount(review.issueCount)}</dd></div>
      </dl>

      <section className="resume-import-review-group" aria-labelledby="import-identity-heading">
        <div className="resume-import-review-heading">
          <b>1</b>
          <div><h3 id="import-identity-heading">{text.identityStep}</h3><p>{text.identityHelp}</p></div>
        </div>
        <div className="resume-import-identity">
          <label className="field">
            <span>{text.detectedName}</span>
            <input value={document.header.fullName} placeholder={text.notFound} onChange={(event) => updateHeader({ fullName: event.target.value })} />
          </label>
          <label className="field">
            <span>{text.detectedHeadline}</span>
            <input value={document.header.headline} placeholder={text.notFound} onChange={(event) => updateHeader({ headline: event.target.value })} />
          </label>
        </div>
        <div className="resume-import-contact-list">
          {document.header.fields.map((field, index) => (
            <div key={field.id} className="resume-import-contact-row">
              <label className="field">
                <span>{text.contactType} {index + 1}</span>
                <span className="resume-import-contact-type">
                  <ContactTypeIcon kind={contactIconKind(field)} />
                  <select
                    value={contactIconKind(field)}
                    onChange={(event) => {
                      const kind = event.target.value as ContactIconKind;
                      updateHeader({
                        fields: document.header.fields.map((current) => current.id === field.id
                          ? { ...current, label: contactTypeLabel(kind, locale), href: "", linkMode: "auto" }
                          : current),
                      });
                    }}
                  >
                    {contactTypeOptions(locale).map((option) => (
                      <option key={option.kind} value={option.kind}>{option.label}</option>
                    ))}
                  </select>
                </span>
              </label>
              <label className="field">
                <span>{text.contactValue}</span>
                <input
                  value={field.value}
                  onChange={(event) => updateHeader({
                    fields: document.header.fields.map((current) => current.id === field.id ? { ...current, value: event.target.value } : current),
                  })}
                />
              </label>
              <button
                type="button"
                className="icon-button"
                aria-label={`${text.removeContact} ${index + 1}`}
                onClick={() => updateHeader({ fields: document.header.fields.filter((current) => current.id !== field.id) })}
              >×</button>
            </div>
          ))}
          <button
            type="button"
            className="resume-import-add-button"
            onClick={() => updateHeader({
              fields: [...document.header.fields, { id: uid(), label: contactTypeLabel("web", locale), value: "", href: "", linkMode: "auto", visible: true }],
            })}
          >+ {text.addContact}</button>
        </div>
      </section>

      <section className="resume-import-review-group" aria-labelledby="import-sections-heading">
        <div className="resume-import-review-heading">
          <b>2</b>
          <div><h3 id="import-sections-heading">{text.sectionsStep}</h3><p>{text.sectionsHelp}</p></div>
        </div>
        <div className="resume-import-section-list">
          {document.blocks.map((block) => {
            const selected = selectedBlocks.has(block.id);
            const issues = review.byBlock[block.id] ?? [];
            return (
              <div key={block.id} className="resume-import-section-card" data-disabled={!selected || undefined}>
                <label className="resume-import-section-toggle">
                  <input type="checkbox" checked={selected} onChange={() => onToggleBlock(block.id)} />
                  <span>
                    <span className="resume-import-section-title">
                      <strong>{block.title}</strong>
                      <em data-review={issues.length ? "needed" : "ready"}>
                        {issues.length ? text.needsReview(issues.length) : text.readyStatus}
                      </em>
                    </span>
                    <small>{blockSummary(block, locale)}</small>
                  </span>
                </label>
                {selected && (
                  <>
                    {issues.length > 0 && (
                      <ul className="resume-import-section-issues">
                        {issues.map((issue) => <li key={`${issue.itemIndex}-${issue.field}`}>{reviewIssueText(issue, locale)}</li>)}
                      </ul>
                    )}
                    <details>
                      <summary>{text.editFields}</summary>
                      <BlockReviewFields
                        block={block}
                        locale={locale}
                        onChange={(nextBlock) => updateBlock(block.id, () => nextBlock)}
                      />
                    </details>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </section>
      <ul className="resume-import-warnings">
        {analysis.warnings
          .filter((warning) => warning !== "name" || !document.header.fullName.trim())
          .filter((warning) => warning !== "contact" || document.header.fields.length === 0)
          .map((warning) => <li key={warning}>{warningText[locale][warning]}</li>)}
      </ul>
    </div>
  );
}

/** Platforma bağlı olmayan türlerin çizgi simgeleri; marka işaretleri dolgudur. */
const genericTypeIcons: Record<GenericIconKind, LucideIcon> = {
  email: Mail,
  phone: Phone,
  location: MapPin,
  web: Globe2,
};

function ContactTypeIcon({ kind }: { kind: ContactIconKind }) {
  if (isBrandIconKind(kind)) {
    const brand = BRAND_ICONS[kind];
    return (
      <svg viewBox={`0 0 ${brand.viewBox} ${brand.viewBox}`} fill="currentColor" stroke="none" aria-hidden="true">
        <path d={brand.path} />
      </svg>
    );
  }
  const Icon = genericTypeIcons[kind];
  return <Icon aria-hidden="true" />;
}

const GENERIC_TYPE_ORDER: GenericIconKind[] = ["email", "phone", "location", "web"];

/**
 * Listede önce günlük türler, sonra platformlar gelir. Platformlar alfabetik
 * sıralanır: kataloğa yeni bir marka eklendiğinde listenin ortasına rastgele
 * düşmesin, kullanıcı aradığını hep aynı yerde bulsun.
 */
function contactTypeOptions(locale: Locale): Array<{ kind: ContactIconKind; label: string }> {
  const brands = (Object.keys(BRAND_ICONS) as BrandIconKind[]).sort((a, b) =>
    BRAND_ICONS[a].title.localeCompare(BRAND_ICONS[b].title),
  );
  return [...GENERIC_TYPE_ORDER, ...brands].map((kind) => ({
    kind,
    label: contactTypeLabel(kind, locale),
  }));
}

function contactTypeLabel(kind: ContactIconKind, locale: Locale) {
  // Marka adları özel isimdir; çevrilmez.
  if (isBrandIconKind(kind)) return BRAND_ICONS[kind].title;
  const labels: Record<Locale, Record<GenericIconKind, string>> = {
    tr: { email: "E-posta", phone: "Telefon", location: "Konum", web: "Web sitesi" },
    en: { email: "Email", phone: "Phone", location: "Location", web: "Website" },
  };
  return labels[locale][kind];
}

function prepareImportedDocument(document: ResumeDocument, selectedBlocks: Set<string>, locale: Locale): ResumeDocument {
  return {
    ...document,
    title: document.header.fullName.trim()
      ? `${document.header.fullName.trim()} ${locale === "tr" ? "CV" : "Resume"}`
      : document.title,
    targetRole: document.header.headline.trim(),
    blocks: document.blocks.filter((block) => selectedBlocks.has(block.id)),
  };
}

function BlockReviewFields({ block, locale, onChange }: { block: ResumeBlock; locale: Locale; onChange: (block: ResumeBlock) => void }) {
  const text = importText[locale];
  const content = block.content;
  const setContent = (nextContent: ResumeBlock["content"]) => onChange({ ...block, content: nextContent });

  return (
    <div className="resume-import-block-fields">
      <label className="field">
        <span>{text.sectionName}</span>
        <input value={block.title} onChange={(event) => onChange({ ...block, title: event.target.value })} />
      </label>

      {content.kind === "text" && (
        <label className="field">
          <span>{text.sectionText}</span>
          <textarea rows={4} value={content.text} onChange={(event) => setContent({ ...content, text: event.target.value })} />
        </label>
      )}

      {content.kind === "timeline" && content.items.map((item, itemIndex) => (
        <fieldset key={item.id} className="resume-import-record">
          <legend>{text.record} {itemIndex + 1}</legend>
          <div className="resume-import-field-grid">
            <label className="field"><span>{text.role}</span><input value={item.title} onChange={(event) => setContent({ ...content, items: content.items.map((current) => current.id === item.id ? { ...current, title: event.target.value } : current) })} /></label>
            <label className="field"><span>{text.organization}</span><input value={item.organization} onChange={(event) => setContent({ ...content, items: content.items.map((current) => current.id === item.id ? { ...current, organization: event.target.value } : current) })} /></label>
            <label className="field"><span>{text.startDate}</span><input value={item.startDate} onChange={(event) => setContent({ ...content, items: content.items.map((current) => current.id === item.id ? { ...current, startDate: event.target.value } : current) })} /></label>
            <label className="field"><span>{text.endDate}</span><input value={item.endDate} onChange={(event) => setContent({ ...content, items: content.items.map((current) => current.id === item.id ? { ...current, endDate: event.target.value } : current) })} /></label>
            <label className="field"><span>{text.location}</span><input value={item.location} onChange={(event) => setContent({ ...content, items: content.items.map((current) => current.id === item.id ? { ...current, location: event.target.value } : current) })} /></label>
            <label className="field">
              <span>{text.locationPlacement}</span>
              <select value={item.locationAlign ?? "left"} onChange={(event) => {
                const locationAlign: TimelineItem["locationAlign"] = event.target.value === "right" ? "right" : "left";
                setContent({ ...content, items: content.items.map((current) => current.id === item.id ? { ...current, locationAlign } : current) });
              }}>
                <option value="left">{text.onLeft}</option>
                <option value="right">{text.onRight}</option>
              </select>
            </label>
          </div>
          <label className="field"><span>{text.description}</span><textarea rows={2} value={item.description} onChange={(event) => setContent({ ...content, items: content.items.map((current) => current.id === item.id ? { ...current, description: event.target.value } : current) })} /></label>
          <ListTextarea
            label={text.highlights}
            rows={3}
            values={item.highlights}
            onCommit={(highlights) => setContent({ ...content, items: content.items.map((current) => current.id === item.id ? { ...current, highlights } : current) })}
          />
        </fieldset>
      ))}

      {content.kind === "tags" && content.groups.map((group, groupIndex) => (
        <div key={group.id} className="resume-import-field-grid">
          <label className="field"><span>{text.groupLabel} {groupIndex + 1}</span><input value={group.label} onChange={(event) => setContent({ ...content, groups: content.groups.map((current) => current.id === group.id ? { ...current, label: event.target.value } : current) })} /></label>
          <CommaListInput
            label={text.tags}
            values={group.tags}
            onCommit={(tags) => setContent({ ...content, groups: content.groups.map((current) => current.id === group.id ? { ...current, tags } : current) })}
          />
        </div>
      ))}

      {content.kind === "pairs" && content.pairs.map((pair, pairIndex) => (
        <div key={pair.id} className="resume-import-field-grid">
          <label className="field"><span>{text.item} {pairIndex + 1}</span><input value={pair.name} onChange={(event) => setContent({ ...content, pairs: content.pairs.map((current) => current.id === pair.id ? { ...current, name: event.target.value } : current) })} /></label>
          <label className="field"><span>{text.detail}</span><input value={pair.detail} onChange={(event) => setContent({ ...content, pairs: content.pairs.map((current) => current.id === pair.id ? { ...current, detail: event.target.value } : current) })} /></label>
        </div>
      ))}

      {content.kind === "bullets" && (
        <ListTextarea
          label={text.items}
          rows={4}
          values={content.bullets.map((bullet) => bullet.text)}
          onCommit={(values) => setContent({ ...content, bullets: values.map((value, index) => ({ id: content.bullets[index]?.id ?? uid(), text: value })) })}
        />
      )}

      {content.kind === "achievements" && content.items.map((item) => (
        <div key={item.id} className="resume-import-field-grid">
          <label className="field"><span>{text.itemTitle}</span><input value={item.title} onChange={(event) => setContent({ ...content, items: content.items.map((current) => current.id === item.id ? { ...current, title: event.target.value } : current) })} /></label>
          <label className="field"><span>{text.detail}</span><input value={item.text} onChange={(event) => setContent({ ...content, items: content.items.map((current) => current.id === item.id ? { ...current, text: event.target.value } : current) })} /></label>
        </div>
      ))}
    </div>
  );
}

/** Liste alanlarında virgül/yeni satır yazarken imlecin kaybolmaması için değişikliği alan çıkışında işler. */
function CommaListInput({ label, values, onCommit }: { label: string; values: string[]; onCommit: (values: string[]) => void }) {
  const serialized = values.join(", ");
  const [draft, setDraft] = useState(serialized);

  return (
    <label className="field">
      <span>{label}</span>
      <input
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => onCommit(draft.split(",").map((value) => value.trim()).filter(Boolean))}
      />
    </label>
  );
}

function ListTextarea({ label, rows, values, onCommit }: { label: string; rows: number; values: string[]; onCommit: (values: string[]) => void }) {
  const serialized = values.join("\n");
  const [draft, setDraft] = useState(serialized);

  return (
    <label className="field">
      <span>{label}</span>
      <textarea
        rows={rows}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => onCommit(draft.split("\n").map((value) => value.trim()).filter(Boolean))}
      />
    </label>
  );
}

function blockSummary(block: ResumeBlock, locale: Locale) {
  const tr = locale === "tr";
  if (block.content.kind === "timeline") {
    const first = block.content.items[0];
    return [
      `${block.content.items.length} ${tr ? "kayıt" : block.content.items.length === 1 ? "entry" : "entries"}`,
      first && [first.title, first.organization].filter(Boolean).join(" · "),
    ].filter(Boolean).join(" — ");
  }
  if (block.content.kind === "tags") {
    const count = block.content.groups.reduce((total, group) => total + group.tags.length, 0);
    return `${count} ${tr ? "yetkinlik" : count === 1 ? "skill" : "skills"}`;
  }
  if (block.content.kind === "pairs") return `${block.content.pairs.length} ${tr ? "satır" : "rows"}`;
  if (block.content.kind === "bullets") return `${block.content.bullets.length} ${tr ? "madde" : "items"}`;
  if (block.content.kind === "achievements") return `${block.content.items.length} ${tr ? "başarı" : "achievements"}`;
  return block.content.text.slice(0, 90) || (tr ? "Boş" : "Empty");
}

function reviewIssueText(issue: ResumeImportFieldIssue, locale: Locale) {
  const record = locale === "tr" ? `Kayıt ${issue.itemIndex + 1}` : `Entry ${issue.itemIndex + 1}`;
  const field = locale === "tr"
    ? { title: "başlık bulunamadı", organization: "kurum bulunamadı", date: "tarih bulunamadı" }[issue.field]
    : { title: "title was not found", organization: "organization was not found", date: "date was not found" }[issue.field];
  return `${record}: ${field}.`;
}

const warningText: Record<Locale, Record<ResumeImportWarning, string>> = {
  tr: {
    name: "Ad soyad güvenle algılanamadı; yukarıdaki alana ekle.",
    contact: "İletişim bilgisi algılanamadı; yukarıdan ekleyebilirsin.",
    sections: "Standart bölüm başlıkları bulunamadı; metin tek parça olarak korunacak.",
    review: "Yanlış eşleşen alanları şimdi düzelt; istemediğin bölümlerin seçimini kaldır.",
  },
  en: {
    name: "A full name could not be detected reliably; you can add it in the editor.",
    contact: "No contact details were detected.",
    sections: "No standard section headings were found; the text will be preserved as one block.",
    review: "Correct mismatched fields now and deselect any section you do not want to import.",
  },
};

const importText = {
  tr: {
    eyebrow: "Yerel CV aktarımı",
    title: "Mevcut CV’ni getir",
    close: "Pencereyi kapat",
    progress: "Aktarım ilerlemesi",
    sourceStep: "Dosya seç",
    reviewStep: "Kontrol et",
    templateStep: "Şablon seç",
    sourceBody: "Mevcut CV dosyanı seç. İçerik bu tarayıcıda okunur; başka bir servise gönderilmez.",
    chooseFile: "CV dosyası seç",
    fileTypes: "PDF, TXT veya Markdown · en fazla 20 MB",
    reading: "Dosya okunuyor…",
    privacy: "Ayrıştırma tamamen bu cihazda, belirli kurallarla yapılır. Sistem bilgi üretmez veya içeriğini bir yapay zekâ servisine göndermez.",
    cancel: "Vazgeç",
    reviewBody: "Bulabildiğimiz bilgileri aşağıda özetledik.",
    reviewNote: "Yazı tipi ve sayfa tasarımı aktarılmaz. İçerik düzenlenebilir bir CV’ye dönüştürülür.",
    continueToTemplate: "Şablon seç →",
    templateBody: "CV’nin görünümünü seç. Kartlar, az önce kontrol ettiğin içeriği kullanır.",
    selectTemplate: "Seç",
    back: "← Geri",
    import: "CV’yi oluştur",
    importing: "Oluşturuluyor…",
    importFailed: "CV oluşturulamadı.",
    readFailed: "Dosya okunamadı.",
    detectedName: "Ad soyad",
    detectedHeadline: "Mesleki unvan",
    sections: "Bölüm",
    contacts: "İletişim",
    lines: "Satır",
    reviewIssues: "Kontrol",
    issueCount: (count: number) => count ? `${count} alan` : "Hazır",
    detectedSections: "Algılanan bölümler",
    notFound: "Bulunamadı",
    identityStep: "Kimlik ve iletişimi doğrula",
    identityHelp: "Yanlış veya eksik bilgiyi doğrudan kendi alanında düzelt.",
    sectionsStep: "Bölümleri ve kayıtları kontrol et",
    sectionsHelp: "Bir bölümü açarak tarih, kurum ve metinleri düzenle; istemediğinin seçimini kaldır.",
    contactType: "Alan türü",
    contactValue: "Bilgi",
    removeContact: "İletişim alanını sil",
    addContact: "İletişim bilgisi ekle",
    editFields: "Alanları kontrol et ve düzenle",
    readyStatus: "Hazır",
    needsReview: (count: number) => `${count} alanı kontrol et`,
    sectionName: "Bölüm adı",
    sectionText: "Metin",
    record: "Kayıt",
    role: "Pozisyon / derece",
    organization: "Kurum",
    startDate: "Başlangıç",
    endDate: "Bitiş",
    location: "Konum",
    locationPlacement: "Konum yerleşimi",
    onLeft: "Solda",
    onRight: "Sağda",
    description: "Açıklama",
    highlights: "Maddeler (her satıra bir madde)",
    groupLabel: "Grup adı",
    tags: "Yetkinlikler (virgülle ayır)",
    item: "Başlık",
    detail: "Detay",
    items: "Maddeler (her satıra bir madde)",
    itemTitle: "Başlık",
  },
  en: {
    eyebrow: "Local resume import",
    title: "Bring in your existing resume",
    close: "Close dialog",
    progress: "Import progress",
    sourceStep: "Choose file",
    reviewStep: "Review",
    templateStep: "Choose template",
    sourceBody: "Choose your existing resume file. It is read in this browser and is not sent to another service.",
    chooseFile: "Choose resume file",
    fileTypes: "PDF, TXT, or Markdown · up to 20 MB",
    reading: "Reading file…",
    privacy: "Parsing happens entirely on this device using explicit rules. The system does not generate information or send your content to an AI service.",
    cancel: "Cancel",
    reviewBody: "Here is what we could identify.",
    reviewNote: "Fonts and page design are not imported. The content becomes an editable resume.",
    continueToTemplate: "Choose template →",
    templateBody: "Choose the look of your resume. The cards use the content you just reviewed.",
    selectTemplate: "Select",
    back: "← Back",
    import: "Create resume",
    importing: "Creating…",
    importFailed: "The resume could not be created.",
    readFailed: "The file could not be read.",
    detectedName: "Full name",
    detectedHeadline: "Professional title",
    sections: "Sections",
    contacts: "Contacts",
    lines: "Lines",
    reviewIssues: "Review",
    issueCount: (count: number) => count ? `${count} fields` : "Ready",
    detectedSections: "Detected sections",
    notFound: "Not found",
    identityStep: "Verify identity and contact details",
    identityHelp: "Correct missing or inaccurate information directly in its field.",
    sectionsStep: "Review sections and entries",
    sectionsHelp: "Open a section to edit dates, organizations, and text; deselect anything you do not need.",
    contactType: "Field type",
    contactValue: "Value",
    removeContact: "Remove contact field",
    addContact: "Add contact detail",
    editFields: "Review and edit fields",
    readyStatus: "Ready",
    needsReview: (count: number) => `Review ${count} fields`,
    sectionName: "Section name",
    sectionText: "Text",
    record: "Entry",
    role: "Role / degree",
    organization: "Organization",
    startDate: "Start date",
    endDate: "End date",
    location: "Location",
    locationPlacement: "Location placement",
    onLeft: "Left",
    onRight: "Right",
    description: "Description",
    highlights: "Highlights (one per line)",
    groupLabel: "Group label",
    tags: "Skills (comma separated)",
    item: "Name",
    detail: "Detail",
    items: "Items (one per line)",
    itemTitle: "Title",
  },
} satisfies Record<Locale, Record<string, string | ((count: number) => string)>>;
