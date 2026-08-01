import type { PDFDocument, PDFFont } from "pdf-lib";
import { fontFileUrl } from "@/lib/fonts";
import type { FontId } from "@/types/resume";

type VariantKey = `${"400" | "700"}-${"normal" | "italic"}`;

type LoadedVariant = {
  latin: PDFFont;
  latinExt: PDFFont;
  /** Yalnızca kapsama sorgusu için tutulan fontkit örneği. */
  latinCoverage: (codePoint: number) => boolean;
  ascent: number;
  descent: number;
  unitsPerEm: number;
};

export type TextSegment = {
  text: string;
  font: PDFFont;
  width: number;
};

/**
 * Fontsource alt kümeleri Türkçe harfleri ikiye böler: `ı`, `ç`, `ö`, `ü` latin
 * dosyasında, `ğ`, `ş`, `İ` ise latin-ext dosyasındadır. PDF'e ikisi de gömülür ve
 * her metin, harflerin bulunduğu dosyaya göre parçalara ayrılarak yazılır. Bu sınıf
 * o ayrımı kapsüller; çağıran taraf tek bir font varmış gibi çalışır.
 */
export class PdfFontSet {
  private variants = new Map<VariantKey, LoadedVariant>();

  private constructor(
    private readonly doc: PDFDocument,
    private readonly fontId: FontId,
  ) {}

  static async create(doc: PDFDocument, fontId: FontId) {
    const set = new PdfFontSet(doc, fontId);
    await set.load(400, "normal");
    return set;
  }

  private key(weight: 400 | 700, style: "normal" | "italic"): VariantKey {
    return `${weight}-${style}` as VariantKey;
  }

  private async load(weight: 400 | 700, style: "normal" | "italic") {
    const key = this.key(weight, style);
    const cached = this.variants.get(key);
    if (cached) return cached;

    const [latinBytes, extBytes] = await Promise.all([
      fetchFont(fontFileUrl(this.fontId, "latin", weight, style)),
      fetchFont(fontFileUrl(this.fontId, "latin-ext", weight, style)),
    ]);

    const fontkit = (await import("@pdf-lib/fontkit")).default;
    const probe = fontkit.create(latinBytes) as {
      hasGlyphForCodePoint: (codePoint: number) => boolean;
      ascent: number;
      descent: number;
      unitsPerEm: number;
    };

    const [latin, latinExt] = await Promise.all([
      this.doc.embedFont(latinBytes, { subset: true }),
      this.doc.embedFont(extBytes, { subset: true }),
    ]);

    const loaded: LoadedVariant = {
      latin,
      latinExt,
      latinCoverage: (codePoint) => probe.hasGlyphForCodePoint(codePoint),
      ascent: probe.ascent,
      descent: probe.descent,
      unitsPerEm: probe.unitsPerEm,
    };
    this.variants.set(key, loaded);
    return loaded;
  }

  async prepare(weight: 400 | 700, style: "normal" | "italic") {
    return this.load(weight, style);
  }

  /** Metni, harfleri kapsayan gömülü fontlara göre parçalara ayırır. */
  segment(variant: LoadedVariant, text: string, size: number): TextSegment[] {
    const segments: TextSegment[] = [];
    let buffer = "";
    let current: PDFFont | null = null;

    const flush = () => {
      if (!buffer || !current) return;
      segments.push({ text: buffer, font: current, width: safeWidth(current, buffer, size) });
      buffer = "";
    };

    for (const char of text) {
      const codePoint = char.codePointAt(0) ?? 0;
      const font = variant.latinCoverage(codePoint) ? variant.latin : variant.latinExt;
      if (font !== current) {
        flush();
        current = font;
      }
      buffer += char;
    }
    flush();
    return segments;
  }

  /** Satır kutusunun tepesinden taban çizgisine olan mesafe (pt). */
  baselineOffset(variant: LoadedVariant, fontSize: number, lineHeight: number) {
    const ascent = (variant.ascent / variant.unitsPerEm) * fontSize;
    const descent = (Math.abs(variant.descent) / variant.unitsPerEm) * fontSize;
    // Tarayıcı, satır yüksekliğinin fazlasını glyph kutusunun altına ve üstüne eşit dağıtır.
    const halfLeading = (lineHeight - (ascent + descent)) / 2;
    return halfLeading + ascent;
  }
}

async function fetchFont(url: string) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(
      `Font dosyası yüklenemedi (${url}). "npm run fonts" komutuyla yeniden üretilebilir.`,
    );
  }
  return new Uint8Array(await response.arrayBuffer());
}

/**
 * Gömülü alt küme, beklenmedik bir karakterle karşılaşırsa genişlik hesabı hata
 * fırlatabilir; bu durumda satır yazımını durdurmak yerine kaba bir tahmin kullanılır.
 */
function safeWidth(font: PDFFont, text: string, size: number) {
  try {
    return font.widthOfTextAtSize(text, size);
  } catch {
    return text.length * size * 0.5;
  }
}
