import { pxToPt } from "@/lib/layout/units";

export type TextRun = {
  text: string;
  /** Satırın sol kenarı ve taban çizgisi, atomun sol-üst köşesine göre (pt). */
  x: number;
  lineTop: number;
  lineHeight: number;
  fontSize: number;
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
    if (style.display === "none") continue;

    const anchor = element.closest("a");
    const shared = {
      fontSize: pxToPt(parseFloat(style.fontSize)),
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
    });
  }
  return fills;
}

export type RuleLine = {
  x: number;
  /** Atomun üst kenarına göre çizginin dikey konumu (pt). */
  y: number;
  width: number;
  thickness: number;
  color: { r: number; g: number; b: number };
};

/**
 * Metin olmayan görsel öğeleri (bölüm başlıklarının altındaki çizgiler gibi) toplar.
 * Bunlar PDF'te ayrıca çizilir; metin katmanına karışmadıkları için ATS çıkarımını
 * etkilemezler.
 */
export function extractRules(root: HTMLElement): RuleLine[] {
  const origin = root.getBoundingClientRect();
  const rules: RuleLine[] = [];
  const elements: HTMLElement[] = [root, ...Array.from(root.querySelectorAll<HTMLElement>("*"))];

  for (const element of elements) {
    const style = window.getComputedStyle(element);
    const thickness = pxToPt(parseFloat(style.borderBottomWidth) || 0);
    if (thickness <= 0 || style.borderBottomStyle === "none") continue;
    const rect = element.getBoundingClientRect();
    if (rect.width <= 0) continue;
    rules.push({
      x: pxToPt(rect.left - origin.left),
      y: pxToPt(rect.bottom - origin.top),
      width: pxToPt(rect.width),
      thickness,
      color: parseColor(style.borderBottomColor),
    });
  }
  return rules;
}

type LineSlice = { text: string; rect: DOMRect };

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
  return Math.min(answer, length);
}

function parseColor(value: string) {
  const match = value.match(/rgba?\(([^)]+)\)/);
  if (!match) return { r: 0, g: 0, b: 0 };
  const [r = 0, g = 0, b = 0] = match[1].split(",").map((part) => parseFloat(part.trim()));
  return { r: r / 255, g: g / 255, b: b / 255 };
}

/** Saydam arka planları ayırt edebilmek için alfa kanalını da döndürür. */
function parseColorWithAlpha(value: string) {
  const match = value.match(/rgba?\(([^)]+)\)/);
  if (!match) return null;
  const parts = match[1].split(",").map((part) => parseFloat(part.trim()));
  const [r = 0, g = 0, b = 0, a = 1] = parts;
  return { r: r / 255, g: g / 255, b: b / 255, a };
}
