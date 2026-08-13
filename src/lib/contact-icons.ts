import { EXTRA_ICON_ENTRIES } from "@/lib/contact-icon-extras";
import { BRAND_ICON_PATHS, BRAND_ICON_TITLES } from "@/lib/contact-icon-paths";

export type BrandIconKind = keyof typeof BRAND_ICON_PATHS | keyof typeof EXTRA_ICON_ENTRIES;

export type BrandIcon = {
  path: string;
  /**
   * Kare görünüm kutusunun kenarı. Ölçek bundan hesaplanır; sabit bir 24
   * varsaymak, dışarıdan alınan bir işareti (LinkedIn 382 birimlik) sayfanın
   * on altı katı büyüklükte çizerdi.
   */
  viewBox: number;
  title: string;
};

/**
 * Tüm marka simgeleri tek yerde. Üretilen katalog `simple-icons` kaynaklıdır ve
 * baştan sona 24 birimlik kutuya oturur; elle tutulan ek dosyada ise her işaret
 * kendi kutusunu taşır.
 */
export const BRAND_ICONS: Record<BrandIconKind, BrandIcon> = {
  ...Object.fromEntries(
    Object.entries(BRAND_ICON_PATHS).map(([kind, path]) => [
      kind,
      { path, viewBox: 24, title: BRAND_ICON_TITLES[kind as keyof typeof BRAND_ICON_TITLES] },
    ]),
  ),
  ...Object.fromEntries(
    Object.entries(EXTRA_ICON_ENTRIES).map(([kind, entry]) => [
      kind,
      { path: entry.path, viewBox: entry.viewBox, title: entry.title },
    ]),
  ),
} as Record<BrandIconKind, BrandIcon>;

export function isBrandIconKind(kind: string): kind is BrandIconKind {
  return kind in BRAND_ICONS;
}
