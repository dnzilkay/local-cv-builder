"use client";

import Link from "next/link";
import { useCallback, useMemo, useRef, useState } from "react";
import { BlocksPanel } from "@/components/editor/BlocksPanel";
import { DesignPanel } from "@/components/editor/DesignPanel";
import { HeaderPanel } from "@/components/editor/HeaderPanel";
import { TemplateGallery } from "@/components/editor/TemplateGallery";
import { TextArea } from "@/components/editor/fields";
import { MeasureLayer, ResumePreview } from "@/components/preview/ResumePreview";
import { useResumeLayout } from "@/components/preview/useResumeLayout";
import { calculateAts } from "@/lib/ats";
import { createPdfFilename } from "@/lib/filename";
import { fitToPages } from "@/lib/layout/fit";
import {
  createTemplateFromDocument,
  downloadBytes,
  exportProject,
  exportTemplate,
  importTemplate,
  applyTemplate,
} from "@/lib/packages";
import { extractPdfText } from "@/lib/pdf";
import { useResumeDocument } from "@/lib/use-resume-document";
import type { HeaderSettings, PageSetup, ResumeDocument, Theme } from "@/types/resume";

type Tab = "content" | "design" | "ats";

const ZOOM_STEPS = [0.5, 0.65, 0.8, 1, 1.25];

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
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(0.8);
  const [pdfText, setPdfText] = useState("");
  const [status, setStatus] = useState<{ tone: "info" | "error"; message: string } | null>(null);
  const [busy, setBusy] = useState(false);
  // Dosya adı belgeden türetilir; kullanıcı elle değiştirirse tercihi korunur.
  const [customFilename, setCustomFilename] = useState<string | null>(null);
  const filename = customFilename ?? createPdfFilename(document);
  const templateInput = useRef<HTMLInputElement>(null);

  const {
    document: measuredDocument,
    atoms,
    geometry,
    layout,
    measureRef,
    stale,
  } = useResumeLayout(document);

  const ats = useMemo(() => calculateAts(document, pdfText), [document, pdfText]);
  const overLimit = layout.pageCount > document.page.maxPages;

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

  const generatePdf = useCallback(async () => {
    if (!measureRef.current) return;
    setBusy(true);
    setStatus({ tone: "info", message: "PDF oluşturuluyor…" });
    try {
      const { exportResumePdf } = await import("@/lib/pdf/export");
      const result = await exportResumePdf({
        document: measuredDocument,
        layout,
        geometry,
        measureRoot: measureRef.current,
      });
      downloadBytes(result.bytes, filename, "application/pdf");
      // Üretilen dosyanın metnini geri okumak, ATS puanını gerçek çıktıya dayandırır.
      const text = await extractPdfText(result.bytes);
      setPdfText(text);
      setStatus(
        text.trim()
          ? {
              tone: "info",
              message: `${result.pageCount} sayfa · ${result.durationMs} ms · metin katmanından ${text.length} karakter okundu.`,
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
      setBusy(false);
    }
  }, [filename, geometry, layout, measureRef, measuredDocument]);

  return (
    <main className="editor-shell">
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
            aria-label="CV dili"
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
            className="secondary-button"
            onClick={() => downloadBytes(exportProject(document), `${document.title}.localcv`)}
          >
            Yedekle
          </button>
          <button type="button" className="primary-button" onClick={() => void generatePdf()} disabled={busy}>
            {busy ? "Oluşturuluyor…" : "PDF indir"}
          </button>
        </div>
      </header>

      <div className="editor-tabs" role="tablist">
        {(
          [
            ["content", "İçerik"],
            ["design", "Tasarım"],
            ["ats", `ATS ${ats.overall}`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            className={tab === key ? "active" : ""}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="editor-workspace">
        <section className="editor-form-pane">
          {tab === "content" && (
            <>
              <HeaderPanel
                document={document}
                onDocument={(patch) => update((current) => ({ ...current, ...patch }))}
                onHeader={patchHeader}
              />
              <BlocksPanel
                document={document}
                activeBlockId={activeBlockId}
                onSelect={setActiveBlockId}
                onUpdateBlock={updateBlock}
                onMoveBlock={moveBlock}
                onAddBlock={addBlock}
                onRemoveBlock={removeBlock}
                overflowBlockId={overflowBlockId(layout.firstOverflowAtomId)}
              />
            </>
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
              />
              <section className="editor-card">
                <div className="card-heading">
                  <div>
                    <span>▦</span>
                    <h2>Hazır şablonlar</h2>
                  </div>
                  <small>Uygulamak içeriğini korur</small>
                </div>
                <p className="muted-copy">
                  Şablon yalnızca tipografiyi, sayfa düzenini ve bölüm iskeletini değiştirir.
                  Yazdığın hiçbir metin silinmez; sonucu beğenmezsen ⌘Z ile geri alabilirsin.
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
                />
              </section>

              <section className="editor-card">
                <div className="card-heading">
                  <div>
                    <span>⇄</span>
                    <h2>Şablon dosyası</h2>
                  </div>
                  <small>Tasarımı içerikten ayrı taşı</small>
                </div>
                <p className="muted-copy">
                  Kendi düzenini dosya olarak dışa aktarabilir, başka bir cihazda ya da başka bir
                  CV’de kullanabilirsin. Dosya kişisel içeriğini taşımaz.
                </p>
                <div className="inline-actions">
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() =>
                      downloadBytes(
                        exportTemplate(createTemplateFromDocument(document, document.title)),
                        `${document.title}.localcv-template`,
                      )
                    }
                  >
                    Şablonu dışa aktar
                  </button>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => templateInput.current?.click()}
                  >
                    Şablon içe aktar
                  </button>
                  <input
                    ref={templateInput}
                    className="sr-only"
                    accept=".localcv-template,application/zip"
                    type="file"
                    onChange={async (event) => {
                      const file = event.target.files?.[0];
                      event.target.value = "";
                      if (!file) return;
                      try {
                        const template = importTemplate(new Uint8Array(await file.arrayBuffer()));
                        update((current) => applyTemplate(current, template));
                        setStatus({ tone: "info", message: `“${template.name}” şablonu uygulandı.` });
                      } catch (error) {
                        setStatus({
                          tone: "error",
                          message: error instanceof Error ? error.message : "Şablon içe aktarılamadı.",
                        });
                      }
                    }}
                  />
                </div>
              </section>
            </>
          )}

          {tab === "ats" && (
            <div className="panel-stack">
              <section className="editor-card ats-hero">
                <div className="score-ring">
                  <strong>{ats.overall}</strong>
                  <span>/ 100</span>
                </div>
                <div>
                  <h2>Açıklanabilir ATS değerlendirmesi</h2>
                  <p>
                    Bu puan işe kabul garantisi değildir. Ayrıştırılabilirlik bölümü, indirdiğin
                    PDF’in metin katmanından okunan gerçek içerikle hesaplanır.
                  </p>
                </div>
              </section>
              <section className="score-grid">
                <div>
                  <span>Ayrıştırılabilirlik · %40</span>
                  <strong>{ats.parseability}</strong>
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
                  placeholder="İlan metnini buraya yapıştır…"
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

          {status && <p className={`status-banner ${status.tone}`}>{status.message}</p>}

          {overLimit && (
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

const saveStateLabel: Record<ReturnType<typeof useResumeDocument>["saveState"], string> = {
  loading: "Yükleniyor…",
  missing: "Belge bulunamadı",
  saved: "Bu cihazda kaydedildi",
  saving: "Kaydediliyor…",
  error: "Kaydedilemedi",
};
