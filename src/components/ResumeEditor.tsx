"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BlocksPanel } from "@/components/editor/BlocksPanel";
import { DesignPanel, type DensityPreset } from "@/components/editor/DesignPanel";
import { HeaderPanel } from "@/components/editor/HeaderPanel";
import { TemplateGallery } from "@/components/editor/TemplateGallery";
import { TextArea } from "@/components/editor/fields";
import { MeasureLayer, ResumePreview } from "@/components/preview/ResumePreview";
import { useResumeLayout } from "@/components/preview/useResumeLayout";
import { calculateAts, type PdfVerificationStatus } from "@/lib/ats";
import { createPdfFilename } from "@/lib/filename";
import { fitToPages } from "@/lib/layout/fit";
import { SAFE_TEXT_MAX_LENGTH } from "@/lib/limits";
import { applyTemplate, downloadBytes } from "@/lib/packages";
import { extractPdfText } from "@/lib/pdf";
import { getLocalePreference, setLocalePreference } from "@/lib/preferences";
import { addKeywordToSkills } from "@/lib/skills";
import { useResumeDocument } from "@/lib/use-resume-document";
import { createWizardState } from "@/lib/wizard";
import type { HeaderSettings, Locale, PageSetup, ResumeDocument, Theme } from "@/types/resume";

type Tab = "content" | "design" | "ats";
type MobilePane = "edit" | "preview";
type PdfAction = "download" | "verify";
type ContentView = "list" | "document" | "header" | "block";

const ZOOM_STEPS = [0.45, 0.65, 0.8, 1, 1.25];

export function ResumeEditor({ id }: { id: string }) {
  const router = useRouter();
  const [preferredLocale, setPreferredLocale] = useState<Locale>("tr");
  const {
    document,
    saveState,
    update,
    updateBlock,
    moveBlock,
    addBlock,
    removeBlock,
    undo,
    redo,
    canUndo,
    canRedo,
    flush,
  } = useResumeDocument(id);

  useEffect(() => {
    queueMicrotask(() => setPreferredLocale(getLocalePreference()));
  }, []);

  if (!document) {
    const text = editorText[preferredLocale];
    return (
      <main className="loading-screen">
        <p>{saveState === "missing" ? text.documentMissing : text.loading}</p>
        <Link href="/resumes">{text.backToResumes}</Link>
      </main>
    );
  }

  return (
    <EditorShell
      document={document}
      saveState={saveState}
      update={update}
      updateBlock={updateBlock}
      moveBlock={moveBlock}
      addBlock={addBlock}
      removeBlock={removeBlock}
      undo={undo}
      redo={redo}
      canUndo={canUndo}
      canRedo={canRedo}
      onWizard={async () => {
        await flush((current) => ({ ...current, wizard: createWizardState() }));
        router.push(`/builder/wizard/${id}`);
      }}
    />
  );
}

type ShellProps = {
  document: ResumeDocument;
  saveState: ReturnType<typeof useResumeDocument>["saveState"];
  /** Profil düzenlemede sihirbaz akışı yoktur; bu durumda tanımsız geçilir. */
  onWizard?: () => Promise<void>;
} & Pick<
  ReturnType<typeof useResumeDocument>,
  "update" | "updateBlock" | "moveBlock" | "addBlock" | "removeBlock" | "undo" | "redo" | "canUndo" | "canRedo"
>;

function EditorShell({
  document,
  saveState,
  update,
  updateBlock,
  moveBlock,
  addBlock,
  removeBlock,
  undo,
  redo,
  canUndo,
  canRedo,
  onWizard,
}: ShellProps) {
  const text = editorText[document.locale];
  const [tab, setTab] = useState<Tab>("content");
  const [mobilePane, setMobilePane] = useState<MobilePane>("edit");
  const [contentView, setContentView] = useState<ContentView>("list");
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const formPaneRef = useRef<HTMLElement>(null);
  const [zoom, setZoom] = useState(0.8);
  const [pdfVerification, setPdfVerification] = useState<{ key: string; text: string } | null>(null);
  const [status, setStatus] = useState<{ tone: "info" | "error"; message: string } | null>(null);
  const [pdfAction, setPdfAction] = useState<PdfAction | null>(null);
  // Dosya adı belgeden türetilir; kullanıcı elle değiştirirse tercihi korunur.
  const [customFilename, setCustomFilename] = useState<string | null>(null);
  const filename = customFilename ?? createPdfFilename(document);

  const {
    document: measuredDocument,
    sourceMeasureAtoms,
    atoms,
    geometry,
    layout,
    sourceMeasureRef,
    measureRef,
    stale,
  } = useResumeLayout(document);

  const verificationKey = useMemo(() => pdfVerificationKey(document), [document]);
  const measuredVerificationKey = useMemo(() => pdfVerificationKey(measuredDocument), [measuredDocument]);
  const pdfStatus: PdfVerificationStatus = !pdfVerification
    ? "unverified"
    : pdfVerification.key === verificationKey
      ? "verified"
      : "stale";
  const ats = useMemo(
    () =>
      calculateAts(
        document,
        pdfStatus === "verified" ? pdfVerification?.text : "",
        document.jobDescription,
        pdfStatus,
      ),
    [document, pdfStatus, pdfVerification?.text],
  );
  const displayedScore = pdfStatus === "verified" ? ats.overall : ats.content;
  const overLimit = layout.pageCount > document.page.maxPages;
  const unsafeOverflowAtomId = layout.outOfBoundsAtomIds[0] ?? null;
  const unsafeOverflowBlockId = overflowBlockId(unsafeOverflowAtomId);
  const hasUnsafeOverflow = unsafeOverflowAtomId !== null;

  useEffect(() => {
    window.document.documentElement.lang = document.locale;
  }, [document.locale]);

  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 760px)");
    const syncZoom = () => setZoom((current) => (mobile.matches ? 0.45 : current === 0.45 ? 0.8 : current));
    syncZoom();
    mobile.addEventListener("change", syncZoom);
    return () => mobile.removeEventListener("change", syncZoom);
  }, []);

  useEffect(() => {
    if (tab === "content") formPaneRef.current?.scrollTo({ top: 0, behavior: "auto" });
  }, [contentView, tab]);

  const patchTheme = useCallback(
    (patch: Partial<Theme>) => update((current) => ({ ...current, theme: { ...current.theme, ...patch } })),
    [update],
  );
  const patchPage = useCallback(
    (patch: Partial<PageSetup>) => update((current) => ({ ...current, page: { ...current.page, ...patch } })),
    [update],
  );
  const patchHeader = useCallback(
    (patch: Partial<HeaderSettings>) =>
      update((current) => ({ ...current, header: { ...current.header, ...patch } })),
    [update],
  );
  const applyDensity = useCallback(
    (preset: DensityPreset) => {
      const settings = {
        compact: {
          theme: { baseFontSize: 9.25, lineHeight: 1.22, sectionGap: 7, itemGap: 4 },
          margins: { top: 12, right: 13, bottom: 12, left: 13 },
        },
        balanced: {
          theme: { baseFontSize: 10, lineHeight: 1.35, sectionGap: 12, itemGap: 7 },
          margins: { top: 16, right: 16, bottom: 16, left: 16 },
        },
        comfortable: {
          theme: { baseFontSize: 10.5, lineHeight: 1.45, sectionGap: 16, itemGap: 9 },
          margins: { top: 20, right: 20, bottom: 20, left: 20 },
        },
      }[preset];
      update((current) => ({
        ...current,
        theme: { ...current.theme, ...settings.theme },
        page: { ...current.page, margins: settings.margins },
      }));
    },
    [update],
  );

  /** Ölçülen toplam yüksekliği kullanarak tipografiyi hedef sayfa sayısına yaklaştırır. */
  const fit = useCallback(() => {
    const totalUsed =
      (layout.pageCount - 1) * geometry.contentHeight +
      (geometry.contentHeight - layout.remainingOnLastPage);
    const result = fitToPages({
      theme: document.theme,
      page: document.page,
      totalUsed,
      allowed: document.page.maxPages * geometry.contentHeight,
    });
    if (!result.changed) {
      setStatus({ tone: "info", message: text.cannotCompressMore });
      return;
    }
    update((current) => ({
      ...current,
      theme: { ...current.theme, ...result.theme },
      page: { ...current.page, ...result.page },
    }));
    setStatus({
      tone: "info",
      message: result.fullyFits ? text.fittedToTarget : text.reducedOneStep,
    });
  }, [document.page, document.theme, geometry.contentHeight, layout, text, update]);

  /**
   * İki sütunlu düzene geçildiğinde bloklar hâlâ tam genişlikte kalır. Kısa ve
   * listeye benzeyen bölümler yan sütuna, uzun anlatımlı olanlar ana sütuna taşınır;
   * sonuç beğenilmezse tek adımda geri alınabilir.
   */
  const autoDistribute = useCallback(() => {
    update((current) => ({
      ...current,
      blocks: current.blocks.map((block) => ({
        ...block,
        column:
          block.content.kind === "tags" || block.content.kind === "pairs" || block.content.kind === "bullets"
            ? "side"
            : "main",
      })),
    }));
    setStatus({ tone: "info", message: text.distributedColumns });
  }, [text, update]);

  // Eksik ifadeler sözlükten geldiği için zaten CV'ye yazılabilir kanonik yazımdadır.
  const addMissingKeyword = useCallback(
    (keyword: string) => {
      update((current) => addKeywordToSkills(current, keyword));
      setStatus({ tone: "info", message: text.keywordAdded(keyword) });
    },
    [text, update],
  );

  const runPdf = useCallback(async (action: PdfAction) => {
    if (layout.outOfBoundsAtomIds.length > 0) {
      setStatus({
        tone: "error",
        message: text.pdfBlockedOverflow,
      });
      return;
    }
    if (!measureRef.current) return;
    setPdfAction(action);
    setStatus({ tone: "info", message: action === "download" ? text.creatingPdf : text.verifyingPdfText });
    try {
      const { exportResumePdf } = await import("@/lib/pdf/export");
      const result = await exportResumePdf({
        document: measuredDocument,
        layout,
        geometry,
        measureRoot: measureRef.current,
      });
      if (action === "download") downloadBytes(result.bytes, filename, "application/pdf");
      // Üretilen dosyanın metnini geri okumak, ATS puanını gerçek çıktıya dayandırır.
      const text = await extractPdfText(result.bytes);
      setPdfVerification(text.trim() ? { key: measuredVerificationKey, text } : null);
      setStatus(
        text.trim()
          ? {
              tone: "info",
              message: editorText[document.locale].pdfResult(action, result.pageCount, text.length),
            }
          : {
              tone: "error",
              message: editorText[document.locale].pdfTextUnreadable,
            },
      );
    } catch (error) {
      setStatus({
        tone: "error",
        message: document.locale === "tr" && error instanceof Error ? error.message : editorText[document.locale].pdfFailed,
      });
    } finally {
      setPdfAction(null);
    }
  }, [document.locale, filename, geometry, layout, measureRef, measuredDocument, measuredVerificationKey, text]);

  return (
    <main className="editor-shell">
      <MeasureLayer
        atoms={sourceMeasureAtoms}
        document={measuredDocument}
        geometry={geometry}
        containerRef={sourceMeasureRef}
      />
      <MeasureLayer
        atoms={atoms}
        document={measuredDocument}
        geometry={geometry}
        containerRef={measureRef}
      />

      <header className="editor-topbar">
        <div className="editor-title">
          <Link href="/resumes" aria-label={text.backToResumes}>
            ←
          </Link>
          <div>
            <strong>{document.title}</strong>
            <span>{text.saveState[saveState]}</span>
          </div>
        </div>
        <div className="topbar-actions">
          {onWizard && (
            <button type="button" className="secondary-button" onClick={() => void onWizard()}>
              {text.fillWithWizard}
            </button>
          )}
          <button type="button" className="icon-button" onClick={undo} disabled={!canUndo} aria-label={text.undo}>
            ↺
          </button>
          <button type="button" className="icon-button" onClick={redo} disabled={!canRedo} aria-label={text.redo}>
            ↻
          </button>
          <select
            aria-label={text.documentLanguage}
            title={text.noAutoTranslation}
            value={document.locale}
            onChange={(event) => {
              const locale = event.target.value as Locale;
              setLocalePreference(locale);
              window.document.documentElement.lang = locale;
              update((current) => ({ ...current, locale }));
            }}
          >
            <option value="tr">TR</option>
            <option value="en">EN</option>
          </select>
          <button
            type="button"
            className="primary-button"
            onClick={() => void runPdf("download")}
            disabled={pdfAction !== null || stale || hasUnsafeOverflow}
            title={hasUnsafeOverflow ? text.fixOverflowFirst : undefined}
          >
            {pdfAction === "download" ? text.creating : text.downloadPdf}
          </button>
        </div>
      </header>

      <div className="editor-tabs" role="tablist">
        {(
          [
            ["content", text.content],
            ["design", text.design],
            ["ats", text.atsScore(displayedScore)],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            id={`editor-tab-${key}`}
            type="button"
            role="tab"
            aria-selected={tab === key}
            aria-controls={`editor-panel-${key}`}
            className={tab === key ? "active" : ""}
            onClick={() => {
              setTab(key);
              setMobilePane("edit");
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <p className="editor-tab-hint">{text.tabHints[tab]}</p>

      <div className="mobile-view-switch" role="group" aria-label={text.editorView}>
        <button
          type="button"
          className={mobilePane === "edit" ? "active" : ""}
          aria-pressed={mobilePane === "edit"}
          onClick={() => setMobilePane("edit")}
        >
          {text.edit}
        </button>
        <button
          type="button"
          className={mobilePane === "preview" ? "active" : ""}
          aria-pressed={mobilePane === "preview"}
          onClick={() => setMobilePane("preview")}
        >
          {text.preview} · {text.pages(layout.pageCount)}
        </button>
      </div>

      {onWizard && (
        <button type="button" className="mobile-wizard-action" onClick={() => void onWizard()}>
          ✦ {text.fillWithWizard}
        </button>
      )}

      <div className="editor-workspace" data-mobile-pane={mobilePane}>
        <section
          ref={formPaneRef}
          className="editor-form-pane"
          id={`editor-panel-${tab}`}
          role="tabpanel"
          aria-labelledby={`editor-tab-${tab}`}
        >
          {tab === "content" && (
            contentView === "document" || contentView === "header" ? (
              <HeaderPanel
                document={document}
                view={contentView}
                onBack={() => setContentView("list")}
                onDocument={(patch) => update((current) => ({ ...current, ...patch }))}
                onHeader={patchHeader}
                onTheme={patchTheme}
              />
            ) : (
              <BlocksPanel
                document={document}
                activeBlockId={activeBlockId}
                editingBlockId={contentView === "block" ? activeBlockId : null}
                onSelect={(rowId) => {
                  // Aynı satıra ikinci tıklama önizlemeyi kapatır (accordion toggle).
                  setActiveBlockId((current) => (current === rowId ? null : rowId));
                  setContentView("list");
                }}
                onBack={() => setContentView("list")}
                onEdit={(rowId) => {
                  if (rowId === "__document") return setContentView("document");
                  if (rowId === "__header") return setContentView("header");
                  setActiveBlockId(rowId);
                  setContentView("block");
                }}
                onSelectDocument={() =>
                  setActiveBlockId((current) => (current === "__document" ? null : "__document"))
                }
                onSelectHeader={() =>
                  setActiveBlockId((current) => (current === "__header" ? null : "__header"))
                }
                onUpdateBlock={updateBlock}
                onMoveBlock={moveBlock}
                onAddBlock={addBlock}
                onRemoveBlock={removeBlock}
                overflowBlockId={unsafeOverflowBlockId ?? overflowBlockId(layout.firstOverflowAtomId)}
              />
            )
          )}

          {tab === "design" && (
            <>
              <DesignPanel
                document={document}
                onTheme={patchTheme}
                onPage={patchPage}
                pageCount={layout.pageCount}
                onFit={fit}
                onAutoDistribute={autoDistribute}
                onDensity={applyDensity}
              />
              <details className="advanced-settings template-settings">
                <summary>
                  <span>{text.readyTemplates}</span>
                  <small>{text.changeLookKeepContent}</small>
                </summary>
                <div className="template-settings-content">
                  <p className="muted-copy">
                    {text.templateExplanation}
                  </p>
                  <TemplateGallery
                    locale={document.locale}
                    actionLabel={text.apply}
                    onApply={(template) => {
                      update((current) => applyTemplate(current, template));
                      setStatus({
                        tone: "info",
                        message: text.templateApplied(template.name),
                      });
                    }}
                    previewWidth={150}
                  />
                </div>
              </details>
            </>
          )}

          {tab === "ats" && (
            <div className="panel-stack">
              <section className="editor-card ats-hero">
                <div className="score-ring">
                  <strong>{displayedScore}</strong>
                  <span>{pdfStatus === "verified" ? "/ 100" : text.contentLower}</span>
                </div>
                <div>
                  <h2>{text.atsAssessment}</h2>
                  <p>{text.atsExplanation}</p>
                </div>
              </section>
              <section className={`editor-card ats-verification ${pdfStatus}`}>
                <div>
                  <span>{text.pdfVerification}</span>
                  <strong>{text.pdfVerificationLabel[pdfStatus]}</strong>
                  <small>{text.pdfVerificationHint[pdfStatus]}</small>
                </div>
                <button
                  type="button"
                  className="secondary-button"
                  disabled={pdfAction !== null || stale || hasUnsafeOverflow}
                  title={hasUnsafeOverflow ? text.fixOverflowFirst : undefined}
                  onClick={() => void runPdf("verify")}
                >
                  {pdfAction === "verify" ? text.verifying : pdfStatus === "verified" ? text.verifyAgain : text.verifyPdf}
                </button>
              </section>
              <section className="score-grid">
                <div>
                  <span>{text.parseability} · %40</span>
                  <strong>{pdfStatus === "verified" ? ats.parseability : "—"}</strong>
                </div>
                <div>
                  <span>{text.contentQuality} · %25</span>
                  <strong>{ats.content}</strong>
                </div>
                <div>
                  <span>{text.jobMatch} · %35</span>
                  <strong>{ats.match}</strong>
                </div>
              </section>
              <section className="editor-card">
                <TextArea
                  label={text.targetJobPosting}
                  rows={10}
                  value={document.jobDescription}
                  maxLength={SAFE_TEXT_MAX_LENGTH}
                  placeholder={text.pastePosting}
                  hint={text.characterCount(document.jobDescription.length, SAFE_TEXT_MAX_LENGTH)}
                  onChange={(jobDescription) => update((current) => ({ ...current, jobDescription }))}
                />
              </section>
              <section className="editor-card">
                <h2>{text.checks}</h2>
                <div className="issue-list">
                  {ats.issues.length === 0 && <p className="muted-copy">{text.noWarnings}</p>}
                  {ats.issues.map((item) => (
                    <div className={`issue ${item.level}`} key={item.id}>
                      <strong>{item.message}</strong>
                      {item.suggestion && <p>{item.suggestion}</p>}
                    </div>
                  ))}
                </div>
                {ats.missingKeywords.length > 0 && (
                  <div className="keyword-block">
                    <strong>{text.missingPhrases}</strong>
                    <p>{text.keywordGuidance}</p>
                    <div className="keyword-list">
                      {ats.missingKeywords.map((keyword) => (
                        <button
                          type="button"
                          className="keyword-chip"
                          key={keyword}
                          aria-label={text.addKeywordLabel(keyword)}
                          onClick={() => addMissingKeyword(keyword)}
                        >
                          <span aria-hidden="true">＋</span> {keyword}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            </div>
          )}
        </section>

        <aside className="preview-pane">
          <div className="preview-toolbar">
            <div className="preview-status">
              <strong>
                {text.pages(layout.pageCount)}
                {overLimit && <span className="badge over">{text.target} {document.page.maxPages}</span>}
              </strong>
              <span>
                {stale ? text.previewUpdating : text.lastPageSpace(Math.round(layout.remainingOnLastPage))}
              </span>
            </div>
            <div className="zoom-controls">
              {ZOOM_STEPS.map((step) => (
                <button
                  key={step}
                  type="button"
                  className={zoom === step ? "active" : ""}
                  onClick={() => setZoom(step)}
                >
                  {Math.round(step * 100)}%
                </button>
              ))}
            </div>
          </div>

          <label className="filename-field">
            <span>{text.filename}</span>
            <input value={filename} onChange={(event) => setCustomFilename(event.target.value)} />
          </label>

          {status && (
            <p className={`status-banner ${status.tone}`} role={status.tone === "error" ? "alert" : "status"}>
              {status.message}
            </p>
          )}

          {hasUnsafeOverflow && (
            <div className="overflow-hint unsafe" role="alert">
              <span>
                <strong>{text.pdfSafety}:</strong> {text.unsafeOverflow}
              </span>
              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  setTab("content");
                  setMobilePane("edit");
                  if (unsafeOverflowAtomId === "__header") {
                    setActiveBlockId(null);
                    setContentView("header");
                  } else if (unsafeOverflowBlockId) {
                    setActiveBlockId(unsafeOverflowBlockId);
                    setContentView("block");
                  }
                }}
              >
                {text.editContent}
              </button>
            </div>
          )}

          {overLimit && !hasUnsafeOverflow && (
            <div className="overflow-hint">
              <span>{text.contentOverflows(layout.pageCount)}</span>
              <button type="button" className="secondary-button" onClick={fit}>
                {text.fitToTarget}
              </button>
            </div>
          )}

          <div className="paper-stage">
            <ResumePreview
              document={measuredDocument}
              geometry={geometry}
              layout={layout}
              zoom={zoom}
              activeBlockId={activeBlockId}
              onSelectBlock={(blockId) => {
                setTab("content");
                setActiveBlockId(blockId);
                setContentView("block");
                setMobilePane("edit");
              }}
            />
          </div>
        </aside>
      </div>
    </main>
  );
}

function overflowBlockId(atomId: string | null) {
  return atomId ? atomId.split(":")[0] : null;
}

function pdfVerificationKey(document: ResumeDocument) {
  const photo = document.header.photo;
  return JSON.stringify({
    locale: document.locale,
    header: {
      ...document.header,
      photo: photo
        ? {
            ...photo,
            dataUrl: photo.dataUrl
              ? `${photo.dataUrl.length}:${photo.dataUrl.slice(0, 32)}:${photo.dataUrl.slice(-32)}`
              : null,
          }
        : null,
    },
    blocks: document.blocks,
    theme: document.theme,
    page: document.page,
  });
}

const editorText = {
  tr: {
    documentMissing: "Belge bulunamadı.", loading: "Yükleniyor…", backToResumes: "CV’lerime dön",
    cannotCompressMore: "Bu ayarlarla daha fazla sıkıştırma okunurluğu bozardı.", fittedToTarget: "Yerleşim hedef sayfa sayısına göre yeniden ölçeklendi.", reducedOneStep: "Bir adım küçültüldü; hâlâ taşıyorsa tekrar deneyebilir veya içerik kısaltabilirsin.", distributedColumns: "Bölümler sütunlara dağıtıldı; geri almak için ⌘Z.",
    pdfBlockedOverflow: "PDF oluşturulmadı: bir içerik tek sayfaya sığmadığı için metin kırpılabilir.", creatingPdf: "PDF oluşturuluyor…", verifyingPdfText: "PDF metin katmanı doğrulanıyor…", pdfResult: (action: PdfAction, pages: number, characters: number) => `${action === "download" ? "PDF indirildi" : "PDF doğrulandı"} · ${pages} sayfa · metin katmanından ${characters} karakter okundu.`, pdfTextUnreadable: "PDF indirildi ama metin katmanı okunamadı; ATS ayrıştırılabilirliği ölçülemiyor.", pdfFailed: "PDF oluşturulamadı.",
    saveState: { loading: "Yükleniyor…", missing: "Belge bulunamadı", saved: "Bu cihazda kaydedildi", saving: "Kaydediliyor…", error: "Kaydedilemedi" },
    undo: "Geri al", redo: "İleri al", fillWithWizard: "Sihirbazla doldur", atsScore: (score: number) => `ATS · ${score}/100`, documentLanguage: "Belge ve arayüz dili", noAutoTranslation: "Mevcut metinler otomatik çevrilmez", fixOverflowFirst: "Önce sayfa dışına taşan içeriği düzenle", creating: "Oluşturuluyor…", downloadPdf: "PDF indir", content: "İçerik", design: "Tasarım", editorView: "Editör görünümü", edit: "Düzenle", preview: "Önizleme", pages: (count: number) => `${count} sayfa`,
    tabHints: {
      content: "Bölümlerini, madde madde içeriğini ve kişisel bilgilerini burada düzenlersin.",
      design: "Yazı tipi, renk, aralık ve hazır şablonlarla CV’nin görünümünü ayarlarsın.",
      ats: "ATS, işverenlerin CV’leri otomatik tarayan başvuru sistemleridir; CV’nin ne kadar okunaklı olduğunu ve ilanla eşleşmesini buradan görürsün.",
    } satisfies Record<Tab, string>,
    readyTemplates: "Hazır şablonlar", changeLookKeepContent: "Görünümü değiştir, içeriği koru", templateExplanation: "Şablon görünümü ve sütun yerleşimini değiştirir. Sonucu beğenmezsen ⌘Z ile geri alabilirsin.", apply: "Uygula", templateApplied: (name: string) => `“${name}” uygulandı; geri almak için ⌘Z.`, contentLower: "içerik",
    atsAssessment: "Açıklanabilir ATS değerlendirmesi", atsExplanation: "İçerik ve ilan eşleşmesi canlı hesaplanır. PDF ayrıştırılabilirliği ayrıca doğrulanır; bu puan işe kabul garantisi değildir.", pdfVerification: "PDF doğrulaması", characterCount: (count: number, max: number) => `${count} / ${max} karakter`,
    pdfVerificationLabel: { unverified: "Henüz doğrulanmadı", verified: "Güncel PDF doğrulandı", stale: "İçerik değişti" } satisfies Record<PdfVerificationStatus, string>,
    pdfVerificationHint: { unverified: "Metin katmanının ATS tarafından okunabildiğini kontrol et.", verified: "Ayrıştırılabilirlik puanı güncel PDF çıktısına dayanıyor.", stale: "Ayrıştırılabilirlik puanı için güncel içerikle yeniden doğrula." } satisfies Record<PdfVerificationStatus, string>,
    verifying: "Doğrulanıyor…", verifyAgain: "Yeniden doğrula", verifyPdf: "PDF’yi doğrula", parseability: "Ayrıştırılabilirlik", contentQuality: "İçerik kalitesi", jobMatch: "İlan eşleşmesi", targetJobPosting: "Hedef iş ilanı", pastePosting: "İlan metnini buraya yapıştır…", checks: "Kontroller", noWarnings: "Uyarı yok.", missingPhrases: "İlanda geçip CV’de olmayan ifadeler", keywordGuidance: "Yalnızca gerçekten sahip olduğun yetkinlikleri ekle.", addKeywordLabel: (value: string) => `${value} yetkinliklere ekle`, keywordAdded: (value: string) => `“${value}” Anahtar Yetkinlikler grubuna eklendi.`, target: "hedef", previewUpdating: "Önizleme güncelleniyor…", lastPageSpace: (space: number) => `Son sayfada ${space} pt boş`, filename: "Dosya adı", pdfSafety: "PDF güvenliği", unsafeOverflow: "Bir içerik tek sayfaya sığmıyor ve çıktıdan kesilebilir.", editContent: "İçeriği düzenle", contentOverflows: (pages: number) => `İçerik ${pages} sayfaya taşıyor.`, fitToTarget: "Hedefe sığdır",
  },
  en: {
    documentMissing: "Document not found.", loading: "Loading…", backToResumes: "Back to my resumes",
    cannotCompressMore: "Further compression with these settings would hurt readability.", fittedToTarget: "The layout was scaled to the target page count.", reducedOneStep: "Reduced by one step. Try again or shorten the content if it still overflows.", distributedColumns: "Sections were distributed across columns; press ⌘Z to undo.",
    pdfBlockedOverflow: "PDF not created: one item does not fit on a page and could be clipped.", creatingPdf: "Creating PDF…", verifyingPdfText: "Verifying the PDF text layer…", pdfResult: (action: PdfAction, pages: number, characters: number) => `${action === "download" ? "PDF downloaded" : "PDF verified"} · ${pages} page${pages === 1 ? "" : "s"} · ${characters} characters read from the text layer.`, pdfTextUnreadable: "The PDF was downloaded, but its text layer could not be read for ATS parsing.", pdfFailed: "The PDF could not be created.",
    saveState: { loading: "Loading…", missing: "Document not found", saved: "Saved on this device", saving: "Saving…", error: "Could not save" },
    undo: "Undo", redo: "Redo", fillWithWizard: "Fill with wizard", atsScore: (score: number) => `ATS · ${score}/100`, documentLanguage: "Document and interface language", noAutoTranslation: "Existing text is not translated automatically", fixOverflowFirst: "Edit the content that extends beyond the page first", creating: "Creating…", downloadPdf: "Download PDF", content: "Content", design: "Design", editorView: "Editor view", edit: "Edit", preview: "Preview", pages: (count: number) => `${count} page${count === 1 ? "" : "s"}`,
    tabHints: {
      content: "Edit your sections, their bullet-point content and your personal details here.",
      design: "Set your resume's look with fonts, colors, spacing and ready-made templates.",
      ats: "ATS are the applicant-tracking systems employers use to auto-scan resumes; see how readable your CV is and how well it matches the posting here.",
    } satisfies Record<Tab, string>,
    readyTemplates: "Templates", changeLookKeepContent: "Change the look, keep the content", templateExplanation: "A template changes the appearance and column layout. Press ⌘Z if you do not like the result.", apply: "Apply", templateApplied: (name: string) => `Applied “${name}”; press ⌘Z to undo.`, contentLower: "content",
    atsAssessment: "Explainable ATS assessment", atsExplanation: "Content and job-posting match are calculated live. PDF parseability is verified separately; this score does not guarantee hiring.", pdfVerification: "PDF verification", characterCount: (count: number, max: number) => `${count} / ${max} characters`,
    pdfVerificationLabel: { unverified: "Not verified yet", verified: "Current PDF verified", stale: "Content changed" } satisfies Record<PdfVerificationStatus, string>,
    pdfVerificationHint: { unverified: "Check whether ATS software can read the text layer.", verified: "The parseability score is based on the current PDF output.", stale: "Verify again with the current content to update parseability." } satisfies Record<PdfVerificationStatus, string>,
    verifying: "Verifying…", verifyAgain: "Verify again", verifyPdf: "Verify PDF", parseability: "Parseability", contentQuality: "Content quality", jobMatch: "Job match", targetJobPosting: "Target job posting", pastePosting: "Paste the job posting here…", checks: "Checks", noWarnings: "No warnings.", missingPhrases: "Phrases in the posting but missing from the resume", keywordGuidance: "Only add skills you genuinely have.", addKeywordLabel: (value: string) => `Add ${value} to skills`, keywordAdded: (value: string) => `Added “${value}” to Core Skills.`, target: "target", previewUpdating: "Updating preview…", lastPageSpace: (space: number) => `${space} pt free on the last page`, filename: "Filename", pdfSafety: "PDF safety", unsafeOverflow: "One item does not fit on a page and may be clipped.", editContent: "Edit content", contentOverflows: (pages: number) => `Content flows onto ${pages} pages.`, fitToTarget: "Fit to target",
  },
} as const;
