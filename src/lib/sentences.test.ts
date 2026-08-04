import { describe, expect, it } from "vitest";
import { findBrokenSentence, looksUnfinished, resplitHighlights, splitSentences } from "@/lib/sentences";

describe("cümlelere ayırma", () => {
  it("düz bir paragrafı cümlelere böler", () => {
    expect(
      splitSentences(
        "Hasta odaklı hizmet sunan bir eczanede staj yaptım. OTC (reçetesiz) ürün önerilerinde görev aldım. Akılcı ilaç kullanımı konusunda deneyim kazandım.",
      ),
    ).toEqual([
      "Hasta odaklı hizmet sunan bir eczanede staj yaptım.",
      "OTC (reçetesiz) ürün önerilerinde görev aldım.",
      "Akılcı ilaç kullanımı konusunda deneyim kazandım.",
    ]);
  });

  it("ondalık sayıyı ve yüzdeyi bölmez", () => {
    expect(splitSentences("Dönüşüm oranını %3.5 artırdım. Sonuç kalıcı oldu.")).toEqual([
      "Dönüşüm oranını %3.5 artırdım.",
      "Sonuç kalıcı oldu.",
    ]);
  });

  it("kısaltmadan sonra bölmez", () => {
    expect(splitSentences("Excel, Power BI vb. araçları kullandım. Raporları haftalık sundum.")).toEqual([
      "Excel, Power BI vb. araçları kullandım.",
      "Raporları haftalık sundum.",
    ]);
  });

  it("küçük harfle devam eden metni yeni cümle saymaz", () => {
    expect(splitSentences("Node.js ile servis yazdım.")).toEqual(["Node.js ile servis yazdım."]);
  });

  it("kullanıcının kendi satır ayrımlarını korur", () => {
    expect(splitSentences("Birinci madde\nİkinci madde")).toEqual(["Birinci madde", "İkinci madde"]);
  });

  it("boş metinde madde üretmez", () => {
    expect(splitSentences("   \n  ")).toEqual([]);
  });
});

describe("yarım madde onarımı", () => {
  it("cümle ortasında biten maddeyi işaretler", () => {
    expect(looksUnfinished("Reçete hazırlama süreçlerine destek")).toBe(true);
    expect(looksUnfinished("Reçete hazırlama süreçlerine destek verdim.")).toBe(false);
    expect(looksUnfinished("")).toBe(false);
  });

  it("cümle ortasından bölünmüş maddeleri birleştirip yeniden ayırır", () => {
    // Gerçek bir kullanıcının çıktısından: tek cümle üç maddeye bölünmüştü.
    const broken = [
      "Aile Sağlığı Merkezi karşısında bulunan bir eczanede staj yaptım. Reçete hazırlama süreçlerine destek",
      "verdim, ilaçların hastalara teslim edilmesine yardımcı oldum. Eczane yönetim sistemleri",
      "ve stok kontrolü konusunda deneyim kazandım.",
    ];

    expect(resplitHighlights(broken)).toEqual([
      "Aile Sağlığı Merkezi karşısında bulunan bir eczanede staj yaptım.",
      "Reçete hazırlama süreçlerine destek verdim, ilaçların hastalara teslim edilmesine yardımcı oldum.",
      "Eczane yönetim sistemleri ve stok kontrolü konusunda deneyim kazandım.",
    ]);
  });

  it("zaten düzgün olan maddeleri birbirine yapıştırmaz", () => {
    const clean = ["Ekip kurdum.", "Süreci hızlandırdım."];
    expect(resplitHighlights(clean)).toEqual(clean);
  });

  it("boş maddeleri atar", () => {
    expect(resplitHighlights(["", "  ", "Tek madde."])).toEqual(["Tek madde."]);
  });

  it("cümlesi sonraki maddede süren maddeyi bulur", () => {
    expect(findBrokenSentence(["Reçete süreçlerine destek", "verdim ve teslim ettim."])).toBe(0);
  });

  it("noktasız ama tamamlanmış kısa maddeleri kusur saymaz", () => {
    expect(findBrokenSentence(["Ekip kurdum", "Süreci hızlandırdım"])).toBe(-1);
    expect(findBrokenSentence(["Tek madde"])).toBe(-1);
    expect(findBrokenSentence([])).toBe(-1);
  });
});
