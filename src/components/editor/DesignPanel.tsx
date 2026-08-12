"use client";

import { Choice, Field, Slider, Toggle } from "@/components/editor/fields";
import { FONT_LIST } from "@/lib/fonts";
import { PAGE_SIZES } from "@/lib/layout/units";
import type { FontId, PageSetup, ResumeDocument, Theme } from "@/types/resume";

export type DensityPreset = "compact" | "balanced" | "comfortable";

type Props = {
  document: ResumeDocument;
  onTheme: (patch: Partial<Theme>) => void;
  onPage: (patch: Partial<PageSetup>) => void;
  pageCount: number;
  onFit?: () => void;
  onAutoDistribute?: () => void;
  onDensity: (preset: DensityPreset) => void;
};

export function DesignPanel({
  document,
  onTheme,
  onPage,
  pageCount,
  onFit,
  onAutoDistribute,
  onDensity,
}: Props) {
  const { theme, page } = document;
  const text = designText[document.locale];
  const overLimit = pageCount > page.maxPages;
  const activeDensity = densityPreset(theme, page);
  const needsDistribution =
    page.columns === 2 && document.blocks.every((block) => block.column === "full");

  return (
    <div className="panel-stack">
      <section className="editor-card design-quick-card">
        <div className="card-heading">
          <div>
            <span>01</span>
            <h2>{text.quickLook}</h2>
          </div>
          <small>{text.commonSettings}</small>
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
              <small>{text.fontNotes[font.id]}</small>
            </button>
          ))}
        </div>

        <div className="design-quick-grid">
          <label className="field color-field">
            <span>{text.accentColor}</span>
            <span className="color-control">
              <input
                type="color"
                value={theme.accent}
                aria-label={text.selectAccentColor}
                onChange={(event) => onTheme({ accent: event.target.value })}
              />
              <em>{theme.accent.toUpperCase()}</em>
            </span>
          </label>

          <div className="field">
            <span>{text.density}</span>
            <div className="choice-row" role="group" aria-label={text.quickDensity}>
              {(
                [
                  ["compact", text.compact],
                  ["balanced", text.balanced],
                  ["comfortable", text.comfortable],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={activeDensity === value ? "choice active" : "choice"}
                  aria-pressed={activeDensity === value}
                  onClick={() => onDensity(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <Choice
            label={text.columnLayout}
            value={String(page.columns) as "1" | "2"}
            options={[
              { value: "1", label: text.oneColumn },
              { value: "2", label: text.twoColumns },
            ]}
            onChange={(value) => onPage({ columns: value === "2" ? 2 : 1 })}
          />
        </div>

        {page.columns === 2 && (
          <p className="notice">
            {text.twoColumnWarning}
          </p>
        )}
        {needsDistribution && onAutoDistribute && (
          <div className="overflow-hint">
            <span>{text.notDistributed}</span>
            <button type="button" className="secondary-button" onClick={onAutoDistribute}>
              {text.autoDistribute}
            </button>
          </div>
        )}
      </section>

      <details className="advanced-settings">
        <summary>
          <span>{text.advanced}</span>
          <small>{text.advancedHint}</small>
        </summary>
        <div className="panel-stack advanced-settings-content">
          <section className="editor-card">
            <div className="card-heading">
              <div>
                <span>Aa</span>
                <h2>{text.typography}</h2>
              </div>
              <small>{text.matchesPdf}</small>
            </div>
            <div className="two-col">
              <Choice
                label={text.typographyProfile}
                value={theme.typographyProfile}
                options={[
                  { value: "standard", label: text.standardTypography },
                  { value: "editorial", label: text.editorialTypography },
                ]}
                onChange={(typographyProfile) => onTheme({ typographyProfile })}
              />
              <Slider label={text.bodySize} min={8} max={13} step={0.25} value={theme.baseFontSize} format={(value) => `${value} pt`} onChange={(baseFontSize) => onTheme({ baseFontSize })} />
              <Slider label={text.lineHeight} min={1} max={1.8} step={0.05} value={theme.lineHeight} format={(value) => value.toFixed(2)} onChange={(lineHeight) => onTheme({ lineHeight })} />
              <Slider label={text.headingScale} min={1} max={1.8} step={0.05} value={theme.headingScale} format={(value) => `${(theme.baseFontSize * value).toFixed(1)} pt`} onChange={(headingScale) => onTheme({ headingScale })} />
              <Slider label={text.sectionGap} min={0} max={30} step={1} value={theme.sectionGap} format={(value) => `${value} pt`} onChange={(sectionGap) => onTheme({ sectionGap })} />
              <Slider label={text.itemGap} min={0} max={20} step={1} value={theme.itemGap} format={(value) => `${value} pt`} onChange={(itemGap) => onTheme({ itemGap })} />
            </div>
          </section>

          <section className="editor-card">
            <div className="card-heading">
              <div>
                <span>¶</span>
                <h2>{text.headingsAndMarkers}</h2>
              </div>
            </div>
            <Choice
              label={text.headingStyle}
              value={theme.headingStyle}
              options={[
                { value: "plain", label: text.plain },
                { value: "caps", label: text.caps },
                { value: "caps-rule", label: text.capsRule },
                { value: "rule", label: text.thinRule },
                { value: "underline", label: text.thickRule },
                { value: "short-rule", label: text.shortRule },
                { value: "caps-short-rule", label: text.capsShortRule },
              ]}
              onChange={(headingStyle) => onTheme({ headingStyle })}
            />
            <Choice
              label={text.dateAlignment}
              value={theme.dateAlign}
              options={[
                { value: "left", label: text.onLeft },
                { value: "right", label: text.onRight },
                { value: "inline", label: text.nextToTitle },
                { value: "below", label: text.underEntry },
              ]}
              onChange={(dateAlign) => onTheme({ dateAlign })}
            />
            <div className="two-col">
              <Field label={text.bullet} value={theme.bulletChar} onChange={(bulletChar) => onTheme({ bulletChar })} hint={text.bulletHint} />
              <ColorField label={text.textColor} value={theme.textColor} locale={document.locale} onChange={(textColor) => onTheme({ textColor })} />
              <ColorField label={text.secondaryText} value={theme.mutedColor} locale={document.locale} onChange={(mutedColor) => onTheme({ mutedColor })} />
            </div>
            <div className="field">
              <span>{text.options}</span>
              <Toggle label={text.coloredHeadings} checked={theme.headingColored} onChange={(headingColored) => onTheme({ headingColored })} />
              <Toggle label={text.underlineLinks} checked={theme.linkUnderline} onChange={(linkUnderline) => onTheme({ linkUnderline })} />
            </div>
          </section>

          <section className="editor-card">
            <div className="card-heading">
              <div>
                <span>▭</span>
                <h2>{text.pageDimensions}</h2>
              </div>
              <small>{PAGE_SIZES[page.size].label}</small>
            </div>
            <Choice label={text.paper} value={page.size} options={[{ value: "a4", label: "A4" }, { value: "letter", label: "Letter" }]} onChange={(size) => onPage({ size })} />

            {page.columns === 2 && (
              <div className="two-col">
                <Slider label={text.sidebarWidth} min={0.22} max={0.46} step={0.01} value={page.sideColumnRatio} format={(value) => `%${Math.round(value * 100)}`} onChange={(sideColumnRatio) => onPage({ sideColumnRatio })} />
                <Slider label={text.columnGap} min={3} max={16} step={1} value={page.columnGap} format={(value) => `${value} mm`} onChange={(columnGap) => onPage({ columnGap })} />
              </div>
            )}

            <div className="two-col">
              {(["top", "right", "bottom", "left"] as const).map((side) => (
                <Slider key={side} label={text.margin(side)} min={8} max={35} step={1} value={page.margins[side]} format={(value) => `${value} mm`} onChange={(value) => onPage({ margins: { ...page.margins, [side]: value } })} />
              ))}
            </div>

            <div className="two-col">
              <Slider label={text.targetPages} min={1} max={4} step={1} value={page.maxPages} format={text.pages} onChange={(maxPages) => onPage({ maxPages })} />
              <div className="field">
                <span>{text.status}</span>
                <p className={overLimit ? "status-line over" : "status-line"}>{text.pageStatus(pageCount, page.maxPages)}</p>
                {overLimit && onFit && <button type="button" className="secondary-button" onClick={onFit}>{text.tryFit}</button>}
              </div>
            </div>
          </section>
        </div>
      </details>
    </div>
  );
}

function ColorField({ label, value, locale, onChange }: { label: string; value: string; locale: ResumeDocument["locale"]; onChange: (value: string) => void }) {
  return (
    <label className="field color-field">
      <span>{label}</span>
      <span className="color-control">
        <input type="color" value={value} aria-label={locale === "tr" ? `${label} seç` : `Select ${label.toLocaleLowerCase("en")}`} onChange={(event) => onChange(event.target.value)} />
        <em>{value.toUpperCase()}</em>
      </span>
    </label>
  );
}

function densityPreset(theme: Theme, page: PageSetup): DensityPreset | null {
  const values: Array<[DensityPreset, number, number, number]> = [
    ["compact", 9.25, 1.22, 12],
    ["balanced", 10, 1.35, 16],
    ["comfortable", 10.5, 1.45, 20],
  ];
  return values.find(([, fontSize, lineHeight, top]) => theme.baseFontSize === fontSize && theme.lineHeight === lineHeight && page.margins.top === top)?.[0] ?? null;
}

const designText = {
  tr: {
    typographyProfile: "Tipografik karakter",
    standardTypography: "Standart",
    editorialTypography: "Editoryal",
    quickLook: "Hızlı görünüm", commonSettings: "En çok kullanılan ayarlar", accentColor: "Vurgu rengi", selectAccentColor: "Vurgu rengini seç", density: "Yoğunluk", quickDensity: "Hızlı yoğunluk", compact: "Sıkı", balanced: "Dengeli", comfortable: "Ferah", columnLayout: "Sütun düzeni", oneColumn: "Tek sütun", twoColumns: "İki sütun", twoColumnWarning: "İki sütun görsel olarak güçlüdür; kritik ATS başvurularında tek sütun daha güvenlidir.", notDistributed: "Bölümler henüz sütunlara dağıtılmadı.", autoDistribute: "Otomatik dağıt", advanced: "Gelişmiş ayarlar", advancedHint: "Punto, aralıklar, başlıklar ve sayfa ölçüleri", typography: "Tipografi ölçüleri", matchesPdf: "PDF ile birebir", bodySize: "Gövde boyutu", lineHeight: "Satır aralığı", headingScale: "Başlık ölçeği", sectionGap: "Bölüm aralığı", itemGap: "Öğe aralığı", headingsAndMarkers: "Başlık ve işaretler", headingStyle: "Bölüm başlığı stili", plain: "Düz", caps: "BÜYÜK", capsRule: "BÜYÜK + çizgi", thinRule: "İnce çizgi", thickRule: "Kalın çizgi", shortRule: "Kısa çizgi", dateAlignment: "Tarih hizası", onLeft: "Solda", onRight: "Sağda", nextToTitle: "Başlık yanında", underEntry: "Kaydın altında", bullet: "Madde işareti", bulletHint: "Boş bırakılırsa gösterilmez.", textColor: "Metin rengi", secondaryText: "İkincil metin", options: "Seçenekler", coloredHeadings: "Bölüm başlıklarını vurgu renginde göster", underlineLinks: "Bağlantıların altını çiz", pageDimensions: "Sayfa ölçüleri", paper: "Kâğıt", sidebarWidth: "Yan sütun genişliği", columnGap: "Sütun arası", margin: (side: "top" | "right" | "bottom" | "left") => `${({ top: "Üst", right: "Sağ", bottom: "Alt", left: "Sol" } as const)[side]} boşluk`, targetPages: "Hedef sayfa sayısı", pages: (value: number) => `${value} sayfa`, status: "Durum", pageStatus: (count: number, target: number) => `${count} sayfa · hedef ${target}`, tryFit: "Hedefe sığdırmayı dene",
    capsShortRule: "BÜYÜK + kısa çizgi",
    fontNotes: { inter: "Modern, ekranda ve baskıda net; nötr bir tercih.", carlito: "Calibri metriklerine sahip; kurumsal şablonlara yakın.", "source-serif-4": "Serif; akademik ve klasik başvurular için." },
  },
  en: {
    typographyProfile: "Typographic character",
    standardTypography: "Standard",
    editorialTypography: "Editorial",
    quickLook: "Quick appearance", commonSettings: "Most-used settings", accentColor: "Accent color", selectAccentColor: "Select accent color", density: "Density", quickDensity: "Quick density", compact: "Compact", balanced: "Balanced", comfortable: "Comfortable", columnLayout: "Column layout", oneColumn: "One column", twoColumns: "Two columns", twoColumnWarning: "Two columns are visually strong, but one column is safer for critical ATS applications.", notDistributed: "Sections have not been distributed across columns yet.", autoDistribute: "Distribute automatically", advanced: "Advanced settings", advancedHint: "Type size, spacing, headings and page dimensions", typography: "Typography dimensions", matchesPdf: "Matches the PDF", bodySize: "Body size", lineHeight: "Line height", headingScale: "Heading scale", sectionGap: "Section spacing", itemGap: "Item spacing", headingsAndMarkers: "Headings and markers", headingStyle: "Section heading style", plain: "Plain", caps: "UPPERCASE", capsRule: "UPPERCASE + rule", thinRule: "Thin rule", thickRule: "Thick rule", shortRule: "Short rule", dateAlignment: "Date alignment", onLeft: "On the left", onRight: "On the right", nextToTitle: "Next to title", underEntry: "Below the entry", bullet: "Bullet character", bulletHint: "Leave blank to hide it.", textColor: "Text color", secondaryText: "Secondary text", options: "Options", coloredHeadings: "Show section headings in the accent color", underlineLinks: "Underline links", pageDimensions: "Page dimensions", paper: "Paper", sidebarWidth: "Sidebar width", columnGap: "Column gap", margin: (side: "top" | "right" | "bottom" | "left") => `${({ top: "Top", right: "Right", bottom: "Bottom", left: "Left" } as const)[side]} margin`, targetPages: "Target page count", pages: (value: number) => `${value} page${value === 1 ? "" : "s"}`, status: "Status", pageStatus: (count: number, target: number) => `${count} page${count === 1 ? "" : "s"} · target ${target}`, tryFit: "Try to fit target",
    capsShortRule: "UPPERCASE + short rule",
    fontNotes: { inter: "Modern and clear on screen and in print; a neutral choice.", carlito: "Calibri-compatible metrics; a close fit for corporate templates.", "source-serif-4": "A serif face for academic and classic applications." },
  },
} as const;
