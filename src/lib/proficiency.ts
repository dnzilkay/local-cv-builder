import { normalizeText } from "@/lib/text";

/** Seviye çubuğundaki kademe sayısı. */
export const PROFICIENCY_STEPS = 5;

/**
 * "Ana dil", "C1", "Advanced" gibi bir seviyeyi beş kademeye çevirir.
 *
 * Çift bloğu yalnızca dil için kullanılmıyor: sertifikalarda `detail` kurum adı,
 * yayınlarda dergi adı oluyor. Bu yüzden çözümleme başarısızsa `null` döner ve
 * arayüz çubuk yerine metni gösterir — tanımadığı bir değeri uydurmaz.
 */
export function proficiencyLevel(detail: string): number | null {
  const value = normalizeText(detail);
  if (!value) return null;

  const table: [RegExp, number][] = [
    [/^(ana dil|anadil|native|mother tongue)$/, 5],
    [/^(c2|proficient|proficiency|ustun|ileri duzey)$/, 5],
    [/^(c1|advanced|ileri)$/, 4],
    [/^(b2|upper intermediate|iyi)$/, 3],
    [/^(b1|intermediate|orta)$/, 3],
    [/^(a2|pre intermediate|elementary|temel)$/, 2],
    [/^(a1|beginner|baslangic)$/, 1],
  ];

  for (const [pattern, level] of table) {
    if (pattern.test(value)) return level;
  }
  return null;
}
