import { describe, expect, it } from "vitest";
import { textItemsToLines } from "@/lib/pdf";
import type { TextContent } from "pdfjs-dist/types/src/display/api";

function item(str: string, x: number, y: number, width: number, height = 10) {
  return { str, x: 0, y: 0, width, height, transform: [1, 0, 0, height, x, y], fontName: "f1", hasEOL: false, dir: "ltr" };
}

describe("PDF metin katmanı", () => {
  it("aynı görsel satırdaki parçaları x konumuna göre sıralar", () => {
    const items = [item("Engineer", 55, 700, 40), item("Deniz", 20, 700, 30)] as unknown as TextContent["items"];
    expect(textItemsToLines(items)).toBe("Deniz Engineer");
  });

  it("harf parçaları gerçekten bitişikse kelimenin içine boşluk koymaz", () => {
    const items = [item("Ö", 20, 700, 8), item("ZGEÇMİŞ", 28.4, 700, 44)] as unknown as TextContent["items"];
    expect(textItemsToLines(items)).toBe("ÖZGEÇMİŞ");
  });

  it("aynı yükseklikteki uzak sütunları aynı satırda hücre olarak korur", () => {
    const items = [item("İŞ DENEYİMİ", 20, 700, 70), item("Proje Koordinatörü", 220, 700, 100)] as unknown as TextContent["items"];
    expect(textItemsToLines(items)).toBe("İŞ DENEYİMİ\tProje Koordinatörü");
  });

  it("tablo sütunlarını sekmeyle ayırırken normal kelime aralığını birleştirir", () => {
    const items = [
      item("2015-", 20, 700, 30),
      item("Uzman", 80, 700, 30),
      item("BAŞKENT", 150, 700, 45),
      item("/ Mimarlık", 198, 700, 55),
      item("Ankara", 310, 700, 35),
    ] as unknown as TextContent["items"];
    expect(textItemsToLines(items)).toBe("2015-\tUzman\tBAŞKENT / Mimarlık\tAnkara");
  });
});
