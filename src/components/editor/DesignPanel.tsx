"use client";

import { Choice, Field, Slider, Toggle } from "@/components/editor/fields";
import { FONT_LIST } from "@/lib/fonts";
import { PAGE_SIZES } from "@/lib/layout/units";
import type { FontId, PageSetup, ResumeDocument, Theme } from "@/types/resume";

type Props = {
  document: ResumeDocument;
  onTheme: (patch: Partial<Theme>) => void;
  onPage: (patch: Partial<PageSetup>) => void;
  /** Ölçülen sayfa sayısı; "tek sayfaya sığdır" önerisi buna göre hesaplanır. */
  pageCount: number;
  onFit?: () => void;
  onAutoDistribute?: () => void;
};

export function DesignPanel({ document, onTheme, onPage, pageCount, onFit, onAutoDistribute }: Props) {
  const { theme, page } = document;
  const overLimit = pageCount > page.maxPages;
  // İki sütuna geçildiğinde bloklar hâlâ tam genişlikteyse düzen değişmiş görünmez.
  const needsDistribution =
    page.columns === 2 && document.blocks.every((block) => block.column === "full");

  return (
    <div className="panel-stack">
      <section className="editor-card">
        <div className="card-heading">
          <div>
            <span>Aa</span>
            <h2>Tipografi</h2>
          </div>
          <small>Ölçüler PDF ile birebir aynı</small>
        </div>

        <div className="font-grid">
          {FONT_LIST.map((font) => (
            <button
              key={font.id}
              type="button"
              className={theme.fontId === font.id ? "font-card active" : "font-card"}
              aria-pressed={theme.fontId === font.id}
              onClick={() => onTheme({ fontId: font.id as FontId })}
            >
              <span style={{ fontFamily: `'${font.cssFamily}', ${font.fallback}` }}>
                {font.label}
              </span>
              <small>{font.note}</small>
            </button>
          ))}
        </div>

        <div className="two-col">
          <Slider
            label="Gövde boyutu"
            min={8}
            max={13}
            step={0.25}
            value={theme.baseFontSize}
            format={(value) => `${value} pt`}
            onChange={(baseFontSize) => onTheme({ baseFontSize })}
          />
          <Slider
            label="Satır aralığı"
            min={1}
            max={1.8}
            step={0.05}
            value={theme.lineHeight}
            format={(value) => value.toFixed(2)}
            onChange={(lineHeight) => onTheme({ lineHeight })}
          />
          <Slider
            label="Başlık ölçeği"
            min={1}
            max={1.8}
            step={0.05}
            value={theme.headingScale}
            format={(value) => `${(theme.baseFontSize * value).toFixed(1)} pt`}
            onChange={(headingScale) => onTheme({ headingScale })}
          />
          <Slider
            label="Bölüm aralığı"
            min={0}
            max={30}
            step={1}
            value={theme.sectionGap}
            format={(value) => `${value} pt`}
            onChange={(sectionGap) => onTheme({ sectionGap })}
          />
          <Slider
            label="Öğe aralığı"
            min={0}
            max={20}
            step={1}
            value={theme.itemGap}
            format={(value) => `${value} pt`}
            onChange={(itemGap) => onTheme({ itemGap })}
          />
        </div>
      </section>

      <section className="editor-card">
        <div className="card-heading">
          <div>
            <span>¶</span>
            <h2>Başlık ve işaretler</h2>
          </div>
        </div>
        <Choice
          label="Bölüm başlığı stili"
          value={theme.headingStyle}
          options={[
            { value: "plain", label: "Düz" },
            { value: "caps", label: "BÜYÜK" },
            { value: "rule", label: "İnce çizgi" },
            { value: "underline", label: "Kalın çizgi" },
          ]}
          onChange={(headingStyle) => onTheme({ headingStyle })}
        />
        <Choice
          label="Tarih hizası"
          value={theme.dateAlign}
          options={[
            { value: "right", label: "Sağda" },
            { value: "inline", label: "Başlık yanında" },
          ]}
          onChange={(dateAlign) => onTheme({ dateAlign })}
        />
        <div className="two-col">
          <Field
            label="Madde işareti"
            value={theme.bulletChar}
            onChange={(bulletChar) => onTheme({ bulletChar })}
            hint="Boş bırakılırsa madde işareti çizilmez."
          />
          <label className="field">
            <span>Vurgu rengi</span>
            <input
              type="color"
              value={theme.accent}
              onChange={(event) => onTheme({ accent: event.target.value })}
            />
          </label>
          <label className="field">
            <span>Metin rengi</span>
            <input
              type="color"
              value={theme.textColor}
              onChange={(event) => onTheme({ textColor: event.target.value })}
            />
          </label>
          <label className="field">
            <span>İkincil metin</span>
            <input
              type="color"
              value={theme.mutedColor}
              onChange={(event) => onTheme({ mutedColor: event.target.value })}
            />
          </label>
        </div>
        <div className="field">
          <span>Seçenekler</span>
          <Toggle
            label="Bölüm başlıklarını vurgu renginde göster"
            checked={theme.headingColored}
            onChange={(headingColored) => onTheme({ headingColored })}
          />
          <Toggle
            label="Bağlantıların altını çiz"
            checked={theme.linkUnderline}
            onChange={(linkUnderline) => onTheme({ linkUnderline })}
          />
        </div>
      </section>

      <section className="editor-card">
        <div className="card-heading">
          <div>
            <span>▭</span>
            <h2>Sayfa düzeni</h2>
          </div>
          <small>{PAGE_SIZES[page.size].label}</small>
        </div>

        <Choice
          label="Kâğıt"
          value={page.size}
          options={[
            { value: "a4", label: "A4" },
            { value: "letter", label: "Letter" },
          ]}
          onChange={(size) => onPage({ size })}
        />

        <Choice
          label="Sütun düzeni"
          value={String(page.columns) as "1" | "2"}
          options={[
            { value: "1", label: "Tek sütun" },
            { value: "2", label: "İki sütun" },
          ]}
          onChange={(value) => onPage({ columns: value === "2" ? 2 : 1 })}
        />

        {page.columns === 2 && (
          <>
            <p className="notice">
              İki sütunlu düzen bazı ATS sistemlerinde okuma sırasını bozabilir. PDF metni yine
              tek akış hâlinde yazılır, ama en güvenli sonuç için tek sütun önerilir.
            </p>
            {needsDistribution && onAutoDistribute && (
              <div className="overflow-hint">
                <span>Bütün bölümler tam genişlikte; sütunlar boş kalıyor.</span>
                <button type="button" className="secondary-button" onClick={onAutoDistribute}>
                  Bölümleri dağıt
                </button>
              </div>
            )}
            <div className="two-col">
              <Slider
                label="Yan sütun genişliği"
                min={0.22}
                max={0.46}
                step={0.01}
                value={page.sideColumnRatio}
                format={(value) => `%${Math.round(value * 100)}`}
                onChange={(sideColumnRatio) => onPage({ sideColumnRatio })}
              />
              <Slider
                label="Sütun arası"
                min={3}
                max={16}
                step={1}
                value={page.columnGap}
                format={(value) => `${value} mm`}
                onChange={(columnGap) => onPage({ columnGap })}
              />
            </div>
          </>
        )}

        <div className="two-col">
          {(["top", "right", "bottom", "left"] as const).map((side) => (
            <Slider
              key={side}
              label={`${marginLabels[side]} boşluk`}
              min={8}
              max={35}
              step={1}
              value={page.margins[side]}
              format={(value) => `${value} mm`}
              onChange={(value) => onPage({ margins: { ...page.margins, [side]: value } })}
            />
          ))}
        </div>

        <div className="two-col">
          <Slider
            label="Hedef sayfa sayısı"
            min={1}
            max={4}
            step={1}
            value={page.maxPages}
            format={(value) => `${value} sayfa`}
            onChange={(maxPages) => onPage({ maxPages })}
          />
          <div className="field">
            <span>Durum</span>
            <p className={overLimit ? "status-line over" : "status-line"}>
              {pageCount} sayfa · hedef {page.maxPages}
            </p>
            {overLimit && onFit && (
              <button type="button" className="secondary-button" onClick={onFit}>
                Hedefe sığdırmayı dene
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

const marginLabels = { top: "Üst", right: "Sağ", bottom: "Alt", left: "Sol" } as const;
