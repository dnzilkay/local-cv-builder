/**
 * Serbest yazılmış metni CV maddelerine ayırır.
 *
 * Neden gerekli: sihirbaz deneyim adımında kullanıcıya birden çok kutu sunuyordu
 * ve kullanıcılar bunları tek bir yazı alanının devamı sanıp cümle ortasında
 * atlıyordu. Çıktıda "…süreçlerine destek" / "verdim, ilaçların…" gibi yarım
 * maddeler oluşuyordu. Artık metin tek alanda yazılıyor ve maddelere burada
 * ayrılıyor.
 */

/**
 * Nokta koyduğu hâlde cümle bitirmeyen yaygın kısaltmalar. Küçük harfe
 * çevrilmiş ve noktasız tutulur.
 */
const ABBREVIATIONS = new Set([
  "vb", "vs", "bkz", "örn", "dr", "doç", "prof", "av", "müh", "yrd",
  "no", "tel", "sok", "cad", "mah", "apt", "st", "mr", "mrs", "ms", "etc",
  "approx", "dept", "inc", "ltd", "co", "jr", "sr", "ph", "d", "e", "g", "i",
]);

/** Cümle sonu sayılacak noktalama. */
const SENTENCE_END = /[.!?…]/;

/**
 * Metni cümlelere böler. Kısaltmalar, ondalık sayılar ve yüzdeler bölünmez;
 * satır sonları kullanıcının kendi ayrımı sayılır ve korunur.
 */
export function splitSentences(text: string): string[] {
  const sentences: string[] = [];

  for (const line of text.split(/\r?\n/)) {
    let start = 0;
    for (let index = 0; index < line.length; index += 1) {
      if (!SENTENCE_END.test(line[index])) continue;

      // Noktalamayı izleyen boşluk yoksa cümle bitmemiştir ("3.5", "a.b").
      const after = line.slice(index + 1);
      const spaceMatch = after.match(/^\s+/);
      if (!spaceMatch) continue;

      // Ardından büyük harf veya rakam gelmiyorsa cümle başlamamıştır.
      const next = after.slice(spaceMatch[0].length);
      if (!next || !/^[\p{Lu}\p{N}]/u.test(next)) continue;

      // "vb." gibi kısaltmalardan sonra bölünmez.
      const word = line.slice(start, index).split(/[\s(]/).pop() ?? "";
      if (ABBREVIATIONS.has(word.toLocaleLowerCase("tr"))) continue;

      const sentence = line.slice(start, index + 1).trim();
      if (sentence) sentences.push(sentence);
      start = index + 1 + spaceMatch[0].length;
      index = start - 1;
    }

    const tail = line.slice(start).trim();
    if (tail) sentences.push(tail);
  }

  return sentences;
}

/** Bir maddenin cümle ortasında kesildiğini gösteren işaretler. */
export function looksUnfinished(text: string) {
  const value = text.trim();
  if (!value) return false;
  return !SENTENCE_END.test(value.slice(-1)) && !/[:;]$/.test(value);
}

/**
 * Cümlesi bir sonraki maddede süren ilk maddenin sırasını verir; yoksa -1.
 *
 * Yalnızca noktalama eksikliğine bakmak yetmez: "Ekip kurdum" gibi kısa ve
 * noktasız maddeler geçerlidir. Asıl kusur, maddenin bitmemesi *ve* bir
 * sonrakinin küçük harfle sürmesidir.
 */
export function findBrokenSentence(bullets: readonly string[]) {
  for (let index = 0; index < bullets.length - 1; index += 1) {
    const next = bullets[index + 1].trim();
    if (looksUnfinished(bullets[index]) && /^\p{Ll}/u.test(next)) return index;
  }
  return -1;
}

/**
 * Var olan maddeleri birleştirip cümlelere göre yeniden ayırır. Kullanıcı
 * yanlışlıkla cümle ortasından bölmüşse tek işlemle düzelir.
 */
export function resplitHighlights(highlights: readonly string[]): string[] {
  const merged = highlights
    .map((line) => line.trim())
    .filter(Boolean)
    .reduce((text, line) => {
      if (!text) return line;
      // Önceki parça cümle bitirmişse yeni satır, bitirmemişse aynı cümlenin
      // devamı olarak boşlukla eklenir.
      return looksUnfinished(text) ? `${text} ${line}` : `${text}\n${line}`;
    }, "");

  return splitSentences(merged);
}
