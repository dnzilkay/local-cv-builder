import type { FontId } from "@/types/resume";

export type FontDefinition = {
  id: FontId;
  /** `public/fonts/fonts.css` içindeki @font-face adıyla birebir aynı olmalı. */
  cssFamily: string;
  fallback: string;
  label: string;
  note: string;
};

/**
 * Dosya adları `scripts/build-fonts.mjs` çıktısıyla aynı kalıbı izler:
 * `<id>-<subset>-<weight>-<style>.<ttf|woff2>`
 */
export const FONTS: Record<FontId, FontDefinition> = {
  inter: {
    id: "inter",
    cssFamily: "Inter",
    fallback: "system-ui, sans-serif",
    label: "Inter",
    note: "Modern, ekranda ve baskıda net; nötr bir tercih.",
  },
  carlito: {
    id: "carlito",
    cssFamily: "Carlito",
    fallback: "Calibri, system-ui, sans-serif",
    label: "Carlito",
    note: "Calibri ile aynı metriklere sahip; kurumsal şablonlara en yakın duran seçenek.",
  },
  "source-serif-4": {
    id: "source-serif-4",
    cssFamily: "Source Serif 4",
    fallback: "Georgia, serif",
    label: "Source Serif 4",
    note: "Serif; akademik ve klasik başvurularda tercih edilir.",
  },
};

export const FONT_LIST = Object.values(FONTS);

export function fontStack(id: FontId) {
  const font = FONTS[id];
  return `'${font.cssFamily}', ${font.fallback}`;
}

export function fontFileUrl(
  id: FontId,
  subset: "latin" | "latin-ext",
  weight: 400 | 700,
  style: "normal" | "italic",
  extension: "ttf" | "woff2" = "ttf",
) {
  return `/fonts/${id}-${subset}-${weight}-${style}.${extension}`;
}
