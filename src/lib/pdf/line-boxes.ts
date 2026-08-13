import { pxToPt } from "@/lib/layout/units";

export type TextRun = {
  text: string;
  /** Satırın sol kenarı ve taban çizgisi, atomun sol-üst köşesine göre (pt). */
  x: number;
  lineTop: number;
  lineHeight: number;
  fontSize: number;
  /** Tarayıcının uyguladığı harf aralığı, pt. */
  letterSpacing: number;
  bold: boolean;
  italic: boolean;
  color: { r: number; g: number; b: number };
  underline: boolean;
  /** Metin bir bağlantının içindeyse hedef URL. */
  href: string | null;
};

/**
 * Bir DOM alt ağacındaki görünür metni, tarayıcının kırdığı satırlar hâlinde çıkarır.
 *
 * Satır kırma kararını tarayıcıya bırakmak önemlidir: önizlemede görülen satır düzeni
 * ile PDF'e yazılan satırlar birebir aynı olur. Kendi sarma algoritmamızı yazsaydık
 * kerning ve boşluk yuvarlama farkları iki çıktıyı zamanla ayrıştırırdı.
 */
export function extractTextRuns(root: HTMLElement): TextRun[] {
  const origin = root.getBoundingClientRect();
  const runs: TextRun[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const textNode = node as Text;
    const raw = textNode.nodeValue ?? "";
    if (!raw.trim()) continue;

    const element = textNode.parentElement;
    if (!element) continue;
    const style = window.getComputedStyle(element);
    if (style.display === "none" || style.visibility === "hidden") continue;

    const anchor = element.closest("a");
    const letterSpacing = Number.parseFloat(style.letterSpacing);
    const shared = {
      fontSize: pxToPt(parseFloat(style.fontSize)),
      letterSpacing: Number.isFinite(letterSpacing) ? pxToPt(letterSpacing) : 0,
      bold: parseInt(style.fontWeight, 10) >= 600,
      italic: style.fontStyle === "italic",
      color: parseColor(style.color),
      underline: style.textDecorationLine.includes("underline"),
      href: anchor?.getAttribute("href") ?? null,
    };

    for (const line of splitIntoLines(textNode)) {
      const text = line.text.replace(/\s+/g, " ").trim();
      if (!text) continue;
      runs.push({
        ...shared,
        text,
        x: pxToPt(line.rect.left - origin.left),
        lineTop: pxToPt(line.rect.top - origin.top),
        lineHeight: pxToPt(line.rect.height),
      });
    }
  }

  return runs;
}

export type ImageBox = {
  src: string;
  x: number;
  /** Atomun üst kenarına göre görselin üst kenarı (pt). */
  y: number;
  width: number;
  height: number;
  /** Yuvarlatma yarıçapı (pt); daire için genişliğin yarısı. */
  radius: number;
};


export type VectorIconBox = {
  /** SVG yolları; hepsi 24×24 kullanıcı biriminde. */
  paths: string[];
  x: number;
  y: number;
  size: number;
  strokeWidth: number;
  color: { r: number; g: number; b: number };
  /**
   * Dolgu mu kontur mu. Marka işaretleri tek bir dolu şekildir; kontur olarak
   * çizilirlerse içi boş bir taslak çıkar. Çizgi simgeleri ise tersine, dolgu
   * ile çizilirse tanınmaz bir leke olur. Değer DOM'daki açık işaretten okunur,
   * hesaplanmış stilden sezilmez.
   */
  filled: boolean;
  /**
   * Yolun kendi koordinat kutusunun kenarı. Ölçek buna bölünerek bulunur;
   * sabit bir 24 varsaymak, başka bir kutuda çizilmiş bir işareti (LinkedIn
   * 382 birimliktir) sayfa boyunda dev bir leke hâline getiriyordu.
   */
  viewBox: number;
};

/** Lucide ikonlarının kullandığı SVG şekilleri. */
const ICON_SHAPES = "path, circle";

/**
 * İşaretlenmiş ikonları PDF'e vektör olarak taşınmak üzere toplar. Şeklin
 * kendisi DOM'dan okunur; ikonlar burada elle yeniden çizilmez, dolayısıyla
 * kataloğa yeni bir ikon eklemek PDF tarafında hiçbir şey gerektirmez.
 */
export function extractVectorIcons(root: HTMLElement): VectorIconBox[] {
  const origin = root.getBoundingClientRect();
  return Array.from(root.querySelectorAll<HTMLElement>("[data-vector-icon]")).flatMap((element) => {
    const svg = element.querySelector("svg");
    const rect = element.getBoundingClientRect();
    if (!svg || rect.width <= 0 || rect.height <= 0) return [];

    const paths = Array.from(svg.querySelectorAll(ICON_SHAPES)).flatMap((shape) => {
      if (shape.tagName.toLowerCase() === "path") {
        const d = shape.getAttribute("d");
        return d ? [d] : [];
      }
      return [circleToPath(shape)];
    });
    if (paths.length === 0) return [];

    // Kutu SVG'nin kendi `viewBox`'ından okunur; kaynaklar aynı ölçüyü
    // kullanmak zorunda değildir ve oran korunarak kare kutuya oturtulur.
    const viewBox = Number.parseFloat((svg.getAttribute("viewBox") ?? "").split(/\s+/)[2] ?? "") || 24;
    const size = Math.min(pxToPt(rect.width), pxToPt(rect.height));
    return [{
      paths,
      x: pxToPt(rect.left - origin.left),
      y: pxToPt(rect.top - origin.top),
      size,
      strokeWidth: (Number.parseFloat(svg.getAttribute("stroke-width") ?? "2") || 2) * (size / viewBox),
      color: parseColor(window.getComputedStyle(element).color),
      filled: element.dataset.vectorIcon === "filled",
      viewBox,
    }];
  });
}

/**
 * Daireyi dört kübik Bézier'e çevirir. pdf-lib yay komutunu her sürümde aynı
 * şekilde yorumlamadığı için eğri kullanmak daha güvenli; sapma gözle
 * görülemeyecek kadar küçüktür (kappa yaklaşımı).
 */
function circleToPath(shape: Element) {
  const cx = Number(shape.getAttribute("cx") ?? 0);
  const cy = Number(shape.getAttribute("cy") ?? 0);
  const r = Number(shape.getAttribute("r") ?? 0);
  const k = r * 0.5522847498;
  return [
    `M ${cx - r} ${cy}`,
    `C ${cx - r} ${cy - k} ${cx - k} ${cy - r} ${cx} ${cy - r}`,
    `C ${cx + k} ${cy - r} ${cx + r} ${cy - k} ${cx + r} ${cy}`,
    `C ${cx + r} ${cy + k} ${cx + k} ${cy + r} ${cx} ${cy + r}`,
    `C ${cx - k} ${cy + r} ${cx - r} ${cy + k} ${cx - r} ${cy}`,
    "Z",
  ].join(" ");
}

/** Portre gibi raster görselleri konumlarıyla toplar. */
export function extractImages(root: HTMLElement): ImageBox[] {
  const origin = root.getBoundingClientRect();
  return Array.from(root.querySelectorAll("img")).flatMap((image) => {
    const rect = image.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0 || !image.src.startsWith("data:")) return [];
    const style = window.getComputedStyle(image);
    const width = pxToPt(rect.width);
    // `border-radius` yüzde olarak verildiğinde hesaplanmış değer piksele çevrilmiş olur.
    const radiusPx = parseFloat(style.borderTopLeftRadius) || 0;
    return [
      {
        src: image.src,
        x: pxToPt(rect.left - origin.left),
        y: pxToPt(rect.top - origin.top),
        width,
        height: pxToPt(rect.height),
        radius: Math.min(pxToPt(radiusPx), width / 2),
      },
    ];
  });
}

export type FillBox = {
  x: number;
  /** Atomun üst kenarına göre dolgunun üst kenarı (pt). */
  y: number;
  width: number;
  height: number;
  color: { r: number; g: number; b: number };
  /** Köşe yarıçapı (pt). Çip ve seviye çubukları önizlemedeki gibi yuvarlak çıksın. */
  radius: number;
};

/**
 * Dolgulu başlık şeritleri gibi arka planları toplar. Metin katmanına girmedikleri
 * için ATS çıkarımını etkilemezler, ama PDF'e çizilmezlerse önizleme ile çıktı ayrışır.
 */
export function extractFills(root: HTMLElement): FillBox[] {
  const origin = root.getBoundingClientRect();
  const elements: HTMLElement[] = [root, ...Array.from(root.querySelectorAll<HTMLElement>("*"))];
  const fills: FillBox[] = [];

  for (const element of elements) {
    const style = window.getComputedStyle(element);
    const color = parseColorWithAlpha(style.backgroundColor);
    if (!color || color.a < 0.05) continue;
    const rect = element.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) continue;
    fills.push({
      x: pxToPt(rect.left - origin.left),
      y: pxToPt(rect.top - origin.top),
      width: pxToPt(rect.width),
      height: pxToPt(rect.height),
      color: { r: color.r, g: color.g, b: color.b },
      radius: cornerRadius(style, rect),
    });
  }
  return fills;
}

/**
 * En küçük köşe yarıçapını pt olarak verir. Kutunun yarısıyla sınırlanır; `999px`
 * gibi "tam yuvarlak" değerleri yazan CSS bu sayede hap biçimine dönüşür.
 */
function cornerRadius(style: CSSStyleDeclaration, rect: DOMRect) {
  const corners = [
    style.borderTopLeftRadius,
    style.borderTopRightRadius,
    style.borderBottomRightRadius,
    style.borderBottomLeftRadius,
  ].map((value) => Number.parseFloat(value) || 0);
  const smallest = Math.min(...corners);
  if (smallest <= 0) return 0;
  return pxToPt(Math.min(smallest, rect.width / 2, rect.height / 2));
}

export type RuleLine = {
  x: number;
  /** Atomun üst kenarına göre çizginin başlangıç noktası (pt). */
  y: number;
  /** Çizginin uzunluğu; dikey çizgilerde yükseklik olarak okunur. */
  width: number;
  thickness: number;
  vertical: boolean;
  color: { r: number; g: number; b: number };
};

/**
 * Metin olmayan çizgileri toplar: bölüm başlıklarının altındaki kurallar, başlık
 * aksan çubukları ve zaman çizelgesinin dikey çizgisi. Dört kenar da okunur, çünkü
 * yalnızca alt kenarla yetinilseydi sol kenarlıkla çizilen aksanlar önizlemede
 * görünüp PDF'te kaybolurdu.
 */
export function extractRules(root: HTMLElement): RuleLine[] {
  const origin = root.getBoundingClientRect();
  const rules: RuleLine[] = [];
  const elements: HTMLElement[] = [root, ...Array.from(root.querySelectorAll<HTMLElement>("*"))];

  for (const element of elements) {
    const style = window.getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    if (rect.width <= 0 && rect.height <= 0) continue;

    const left = pxToPt(rect.left - origin.left);
    const top = pxToPt(rect.top - origin.top);
    const width = pxToPt(rect.width);
    const height = pxToPt(rect.height);

    const sides = [
      { w: style.borderBottomWidth, s: style.borderBottomStyle, c: style.borderBottomColor, x: left, y: top + height, len: width, vertical: false },
      { w: style.borderTopWidth, s: style.borderTopStyle, c: style.borderTopColor, x: left, y: top, len: width, vertical: false },
      { w: style.borderLeftWidth, s: style.borderLeftStyle, c: style.borderLeftColor, x: left, y: top, len: height, vertical: true },
      { w: style.borderRightWidth, s: style.borderRightStyle, c: style.borderRightColor, x: left + width, y: top, len: height, vertical: true },
    ];

    for (const side of sides) {
      const thickness = pxToPt(parseFloat(side.w) || 0);
      if (thickness <= 0 || side.s === "none" || side.len <= 0) continue;
      rules.push({
        x: side.x,
        y: side.y,
        width: side.len,
        thickness,
        vertical: side.vertical,
        color: parseColor(side.c),
      });
    }
  }
  return rules;
}

type LineSlice = { text: string; rect: DOMRect };

/** Sayfalama için işaretlenmiş düz metni tarayıcının gerçek satır kırımlarına böler. */
export function extractSplittableTextLines(root: HTMLElement): string[] {
  const target = root.querySelector<HTMLElement>("[data-splittable-text]");
  if (!target) return [];
  const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
  const lines: string[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    lines.push(...splitIntoLines(node as Text).map((line) => line.text));
  }
  return lines;
}

/** Metin düğümünü tarayıcının ürettiği satır kutularına böler. */
function splitIntoLines(node: Text): LineSlice[] {
  const range = document.createRange();
  range.selectNodeContents(node);
  const rects = Array.from(range.getClientRects()).filter((rect) => rect.width > 0 || rect.height > 0);
  const value = node.nodeValue ?? "";

  if (rects.length <= 1) {
    return rects.length === 1 ? [{ text: value, rect: rects[0] }] : [];
  }

  // Çok satırlı düğümlerde her satırın bittiği karakteri ikili aramayla bulmak,
  // karakter karakter ölçmeye göre çok daha az layout okuması gerektirir.
  const slices: LineSlice[] = [];
  let start = 0;
  for (let lineIndex = 0; lineIndex < rects.length - 1; lineIndex += 1) {
    const end = findLineEnd(node, start, value.length, lineIndex);
    if (end <= start) break;
    slices.push({ text: value.slice(start, end), rect: rects[lineIndex] });
    start = end;
  }
  slices.push({ text: value.slice(start), rect: rects[rects.length - 1] });
  return slices;
}

/** `lineIndex` numaralı satırın son karakterinden sonraki konumu döndürür. */
function findLineEnd(node: Text, start: number, length: number, lineIndex: number) {
  const range = document.createRange();
  const linesUpTo = (offset: number) => {
    range.setStart(node, 0);
    range.setEnd(node, offset);
    return range.getClientRects().length;
  };

  let low = start + 1;
  let high = length;
  let answer = length;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (linesUpTo(mid) > lineIndex + 1) {
      answer = mid;
      high = mid - 1;
    } else {
      low = mid + 1;
    }
  }
  // `answer`, bir sonraki satırdaki ilk karakteri aralığa dahil eden ilk konumdur.
  return Math.min(Math.max(start + 1, answer - 1), length);
}

/**
 * Çizgi ve metin renkleri için hesaplanmış CSS rengini okur. Alfa kanalını
 * yok sayar; çizgiler PDF'e opak çizilir.
 *
 * Ayrıştırma `parseColorWithAlpha` ile ortaktır: `color-mix()` kullanan bir
 * kural tarayıcıda `color(srgb …)` biçiminde hesaplanıyor ve yalnızca `rgb()`
 * arayan bir çözümleyici bunu sessizce siyaha düşürüyordu — çizgi önizlemede
 * doğru renkte görünüp PDF'te siyah çıkıyordu.
 */
function parseColor(value: string) {
  const parsed = parseColorWithAlpha(value);
  if (!parsed) return { r: 0, g: 0, b: 0 };
  return { r: parsed.r, g: parsed.g, b: parsed.b };
}

/** Saydam arka planları ayırt edebilmek için alfa kanalını da döndürür. */
/**
 * Hesaplanmış CSS rengini okur.
 *
 * `rgb()` dışında `color(srgb …)` da gerekli: `color-mix()` kullanan bir kural
 * tarayıcıda bu biçimde hesaplanıyor ve yalnızca `rgb()` arayan bir çözümleyici
 * onu sessizce atlıyor — dolgu önizlemede görünüp PDF'te kayboluyordu.
 */
export function parseColorWithAlpha(value: string) {
  const rgbMatch = value.match(/rgba?\(([^)]+)\)/);
  if (rgbMatch) {
    const parts = rgbMatch[1].split(/[,/]/).map((part) => parseFloat(part.trim()));
    const [r = 0, g = 0, b = 0, a = 1] = parts;
    return { r: r / 255, g: g / 255, b: b / 255, a };
  }

  // color(srgb 0.05 0.46 0.43 / 0.12) — bileşenler 0–1 aralığında.
  const srgbMatch = value.match(/color\(srgb\s+([^)]+)\)/);
  if (srgbMatch) {
    const parts = srgbMatch[1].split(/[\s/]+/).filter(Boolean).map((part) => parseFloat(part));
    const [r = 0, g = 0, b = 0, a = 1] = parts;
    return { r, g, b, a };
  }
  return null;
}
