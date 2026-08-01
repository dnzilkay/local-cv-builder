import type { PageSetup, Theme } from "@/types/resume";

export type FitInput = {
  theme: Theme;
  page: PageSetup;
  /** Ölçülen içeriğin toplam yüksekliği (pt). */
  totalUsed: number;
  /** Hedef sayfa sayısına karşılık gelen kullanılabilir yükseklik (pt). */
  allowed: number;
};

export type FitResult = {
  theme: Partial<Theme>;
  page: Partial<PageSetup>;
  /** Öneri tek turda hedefe ulaşamıyorsa arayüz bunu belirtir. */
  fullyFits: boolean;
  changed: boolean;
};

const MIN_FONT_SIZE = 8.5;
const MIN_LINE_HEIGHT = 1.12;
const MIN_SECTION_GAP = 4;
const MIN_ITEM_GAP = 2;
const MIN_MARGIN = 12;
/** Tek seferde uygulanan en büyük küçültme; okunurluğu bir hamlede bozmamak için. */
const MAX_SHRINK = 0.85;

const quarter = (value: number) => Math.round(value * 4) / 4;

/**
 * İçeriği hedef sayfa sayısına yaklaştırmak için tipografi ve kenar boşluklarını
 * ölçekler. Kullanıcının girdiği metne dokunmaz: yalnızca yerleşim parametrelerini
 * değiştirir, böylece geri alma tek adımda mümkün olur.
 */
export function fitToPages({ theme, page, totalUsed, allowed }: FitInput): FitResult {
  if (totalUsed <= 0 || allowed <= 0 || totalUsed <= allowed) {
    return { theme: {}, page: {}, fullyFits: true, changed: false };
  }

  const needed = allowed / totalUsed;
  const scale = Math.max(needed, MAX_SHRINK);

  const nextTheme: Partial<Theme> = {
    baseFontSize: Math.max(MIN_FONT_SIZE, quarter(theme.baseFontSize * scale)),
    lineHeight: Math.max(MIN_LINE_HEIGHT, Number((theme.lineHeight * scale).toFixed(2))),
    sectionGap: Math.max(MIN_SECTION_GAP, Math.round(theme.sectionGap * scale)),
    itemGap: Math.max(MIN_ITEM_GAP, Math.round(theme.itemGap * scale)),
  };

  // Boşluklardan kazanılacak yer kaldıysa kenarları da daralt.
  const marginScale = needed < 0.94 ? 0.88 : 1;
  const nextPage: Partial<PageSetup> =
    marginScale === 1
      ? {}
      : {
          margins: {
            top: Math.max(MIN_MARGIN, Math.round(page.margins.top * marginScale)),
            right: Math.max(MIN_MARGIN, Math.round(page.margins.right * marginScale)),
            bottom: Math.max(MIN_MARGIN, Math.round(page.margins.bottom * marginScale)),
            left: Math.max(MIN_MARGIN, Math.round(page.margins.left * marginScale)),
          },
        };

  const changed =
    nextTheme.baseFontSize !== theme.baseFontSize ||
    nextTheme.lineHeight !== theme.lineHeight ||
    nextTheme.sectionGap !== theme.sectionGap ||
    nextTheme.itemGap !== theme.itemGap ||
    Object.keys(nextPage).length > 0;

  return { theme: nextTheme, page: nextPage, fullyFits: needed >= MAX_SHRINK, changed };
}
