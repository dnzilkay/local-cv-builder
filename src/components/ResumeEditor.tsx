"use client";

import Link from "next/link";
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
import { useResumeDocument } from "@/lib/use-resume-document";
import type { HeaderSettings, PageSetup, ResumeDocument, Theme } from "@/types/resume";

type Tab = "content" | "design" | "ats";
type MobilePane = "edit" | "preview";
type PdfAction = "download" | "verify";
type ContentView = "list" | "document" | "header" | "block";

const ZOOM_STEPS = [0.45, 0.65, 0.8, 1, 1.25];

export function ResumeEditor({ id }: { id: string }) {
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
  } = useResumeDocument(id);

  if (!document) {
    return (
      <main className="loading-screen">
        <p>{saveState === "missing" ? "Belge bulunamadı." : "Yükleniyor…"}</p>
        <Link href="/builder">CV’lerime dön</Link>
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
    />
  );
}

type ShellProps = {
  document: ResumeDocument;
  saveState: ReturnType<typeof useResumeDocument>["saveState"];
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
}: ShellProps) {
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
      setStatus({ tone: "info", message: "Bu ayarlarla daha fazla sıkıştırma okunurluğu bozardı." });
      return;
    }
    update((current) => ({
      ...current,
      theme: { ...current.theme, ...result.theme },
      page: { ...current.page, ...result.page },
    }));
    setStatus({
      tone: "info",
      message: result.fullyFits
        ? "Yerleşim hedef sayfa sayısına göre yeniden ölçeklendi."
        : "Bir adım küçültüldü; hâlâ taşıyorsa tekrar deneyebilir veya içerik kısaltabilirsin.",
    });
  }, [document.page, document.theme, geometry.contentHeight, layout, update]);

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
    setStatus({ tone: "info", message: "Bölümler sütunlara dağıtıldı; geri almak için ⌘Z." });
  }, [update]);

  const runPdf = useCallback(async (action: PdfAction) => {
    if (layout.outOfBoundsAtomIds.length > 0) {
      setStatus({
        tone: "error",
        message: "PDF oluşturulmadı: bir içerik tek sayfaya sığmadığı için metin kırpılabilir.",
      });
      return;
    }
    if (!measureRef.current) return;
    setPdfAction(action);
    setStatus({ tone: "info", message: action === "download" ? "PDF oluşturuluyor…" : "PDF metin katmanı doğrulanıyor…" });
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
              message: `${action === "download" ? "PDF indirildi" : "PDF doğrulandı"} · ${result.pageCount} sayfa · metin katmanından ${text.length} karakter okundu.`,
            }
          : {
              tone: "error",
              message: "PDF indirildi ama metin katmanı okunamadı; ATS ayrıştırılabilirliği ölçülemiyor.",
            },
      );
    } catch (error) {
      setStatus({
        tone: "error",
        message: error instanceof Error ? error.message : "PDF oluşturulamadı.",
      });
    } finally {
      setPdfAction(null);
    }
  }, [filename, geometry, layout, measureRef, measuredDocument, measuredVerificationKey]);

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
          <Link href="/builder" aria-label="CV’lerime dön">
            ←
          </Link>
          <div>
            <strong>{document.title}</strong>
            <span>{saveStateLabel[saveState]}</span>
          </div>
        </div>
        <div className="topbar-actions">
          <button type="button" className="icon-button" onClick={undo} disabled={!canUndo} aria-label="Geri al">
            ↺
          </button>
          <button type="button" className="icon-button" onClick={redo} disabled={!canRedo} aria-label="İleri al">
            ↻
          </button>
          <select
            aria-label="İçerik ve ATS dili"
            title="Mevcut metinler otomatik çevrilmez"
            value={document.locale}
            onChange={(event) =>
              update((current) => ({ ...current, locale: event.target.value as "tr" | "en" }))
            }
          >
            <option value="tr">TR</option>
            <option value="en">EN</option>
          </select>
          <button
            type="button"
            className="primary-button"
            onClick={() => void runPdf("download")}
            disabled={pdfAction !== null || stale || hasUnsafeOverflow}
            title={hasUnsafeOverflow ? "Önce sayfa dışına taşan içeriği düzenle" : undefined}
          >
            {pdfAction === "download" ? "Oluşturuluyor…" : "PDF indir"}
          </button>
        </div>
      </header>

      <div className="editor-tabs" role="tablist">
        {(
          [
            ["content", "İçerik"],
            ["design", "Tasarım"],
            ["ats", `ATS ${displayedScore}`],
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

      <div className="mobile-view-switch" role="group" aria-label="Editör görünümü">
        <button
          type="button"
          className={mobilePane === "edit" ? "active" : ""}
          aria-pressed={mobilePane === "edit"}
          onClick={() => setMobilePane("edit")}
        >
          Düzenle
        </button>
        <button
          type="button"
          className={mobilePane === "preview" ? "active" : ""}
          aria-pressed={mobilePane === "preview"}
          onClick={() => setMobilePane("preview")}
        >
          Önizleme · {layout.pageCount} sayfa
        </button>
      </div>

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
                mode={contentView === "block" ? "detail" : "list"}
                activeBlockId={activeBlockId}
                onSelect={(blockId) => {
                  setActiveBlockId(blockId);
                  setContentView("block");
                }}
                onBack={() => {
                  setActiveBlockId(null);
                  setContentView("list");
                }}
                onSelectDocument={() => setContentView("document")}
                onSelectHeader={() => setContentView("header")}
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
                  <span>Hazır şablonlar</span>
                  <small>Görünümü değiştir, içeriği koru</small>
                </summary>
                <div className="template-settings-content">
                  <p className="muted-copy">
                    Şablon görünümü ve sütun yerleşimini değiştirir. Sonucu beğenmezsen ⌘Z ile geri alabilirsin.
                  </p>
                  <TemplateGallery
                    locale={document.locale}
                    onApply={(template) => {
                      update((current) => applyTemplate(current, template));
                      setStatus({
                        tone: "info",
                        message: `“${template.name}” uygulandı; geri almak için ⌘Z.`,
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
                  <span>{pdfStatus === "verified" ? "/ 100" : "içerik"}</span>
                </div>
                <div>
                  <h2>Açıklanabilir ATS değerlendirmesi</h2>
                  <p>
                    İçerik ve ilan eşleşmesi canlı hesaplanır. PDF ayrıştırılabilirliği ayrıca
                    doğrulanır; bu puan işe kabul garantisi değildir.
                  </p>
                </div>
              </section>
              <section className={`editor-card ats-verification ${pdfStatus}`}>
                <div>
                  <span>PDF doğrulaması</span>
                  <strong>{pdfVerificationLabel[pdfStatus]}</strong>
                  <small>{pdfVerificationHint[pdfStatus]}</small>
                </div>
                <button
                  type="button"
                  className="secondary-button"
                  disabled={pdfAction !== null || stale || hasUnsafeOverflow}
                  title={hasUnsafeOverflow ? "Önce sayfa dışına taşan içeriği düzenle" : undefined}
                  onClick={() => void runPdf("verify")}
                >
                  {pdfAction === "verify" ? "Doğrulanıyor…" : pdfStatus === "verified" ? "Yeniden doğrula" : "PDF’yi doğrula"}
                </button>
              </section>
              <section className="score-grid">
                <div>
                  <span>Ayrıştırılabilirlik · %40</span>
                  <strong>{pdfStatus === "verified" ? ats.parseability : "—"}</strong>
                </div>
                <div>
                  <span>İçerik kalitesi · %25</span>
                  <strong>{ats.content}</strong>
                </div>
                <div>
                  <span>İlan eşleşmesi · %35</span>
                  <strong>{ats.match}</strong>
                </div>
              </section>
              <section className="editor-card">
                <TextArea
                  label="Hedef iş ilanı"
                  rows={10}
                  value={document.jobDescription}
                  maxLength={SAFE_TEXT_MAX_LENGTH}
                  placeholder="İlan metnini buraya yapıştır…"
                  hint={`${document.jobDescription.length} / ${SAFE_TEXT_MAX_LENGTH} karakter`}
                  onChange={(jobDescription) => update((current) => ({ ...current, jobDescription }))}
                />
              </section>
              <section className="editor-card">
                <h2>Kontroller</h2>
                <div className="issue-list">
                  {ats.issues.length === 0 && <p className="muted-copy">Uyarı yok.</p>}
                  {ats.issues.map((item) => (
                    <div className={`issue ${item.level}`} key={item.id}>
                      <strong>{item.message}</strong>
                      {item.suggestion && <p>{item.suggestion}</p>}
                    </div>
                  ))}
                </div>
                {ats.missingKeywords.length > 0 && (
                  <div className="keyword-block">
                    <strong>İlanda geçip CV’de olmayan ifadeler</strong>
                    <p>{ats.missingKeywords.join(" · ")}</p>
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
                {layout.pageCount} sayfa
                {overLimit && <span className="badge over">hedef {document.page.maxPages}</span>}
              </strong>
              <span>
                {stale ? "Önizleme güncelleniyor…" : `Son sayfada ${Math.round(layout.remainingOnLastPage)} pt boş`}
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
            <span>Dosya adı</span>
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
                <strong>PDF güvenliği:</strong> Bir içerik tek sayfaya sığmıyor ve çıktıdan kesilebilir.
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
                İçeriği düzenle
              </button>
            </div>
          )}

          {overLimit && !hasUnsafeOverflow && (
            <div className="overflow-hint">
              <span>İçerik {layout.pageCount} sayfaya taşıyor.</span>
              <button type="button" className="secondary-button" onClick={fit}>
                Hedefe sığdır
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

const pdfVerificationLabel: Record<PdfVerificationStatus, string> = {
  unverified: "Henüz doğrulanmadı",
  verified: "Güncel PDF doğrulandı",
  stale: "İçerik değişti",
};

const pdfVerificationHint: Record<PdfVerificationStatus, string> = {
  unverified: "Metin katmanının ATS tarafından okunabildiğini kontrol et.",
  verified: "Ayrıştırılabilirlik puanı güncel PDF çıktısına dayanıyor.",
  stale: "Ayrıştırılabilirlik puanı için güncel içerikle yeniden doğrula.",
};

const saveStateLabel: Record<ReturnType<typeof useResumeDocument>["saveState"], string> = {
  loading: "Yükleniyor…",
  missing: "Belge bulunamadı",
  saved: "Bu cihazda kaydedildi",
  saving: "Kaydediliyor…",
  error: "Kaydedilemedi",
};
