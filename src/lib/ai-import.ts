import type { Locale } from "@/types/resume";

/**
 * AI ile içe aktarmanın çıktı sözleşmesi. Kullanıcı bu şablonu bir AI aracına
 * verir, model kendi CV bilgileriyle doldurur ve sonuç `importJsonResumeText`'e
 * yapıştırılır. Biçim, kasıtlı olarak `json-resume.ts`'in okuduğu JSON Resume'dur:
 * yeni bir ayrıştırıcıya gerek kalmadan mevcut içe aktarma yolu yeniden kullanılır.
 *
 * Bu obje tek kaynaktır; `docs/ai-import/local-cv.ai-sablon.json` insan-okunur bir
 * kopyadır. Alan adları JSON Resume'a sadıktır (iş için `name`=kurum,
 * `position`=unvan; eğitim için `institution`=okul, `area`=bölüm), çünkü içe
 * aktarma motoru eşlemeyi bu adlara göre yapar.
 */
export const AI_IMPORT_TEMPLATE = {
  $schema: "https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json",
  basics: {
    name: "Ad Soyad",
    label: "Hedef Unvan (ör. Kıdemli Yazılım Mühendisi)",
    email: "ad.soyad@example.com",
    phone: "+90 5xx xxx xx xx",
    url: "https://kisisel-site.example.com",
    summary:
      "2-4 cümlelik profesyonel özet. Kaç yıl deneyim, uzmanlık alanı ve öne çıkan güçlü yönler.",
    location: { city: "İstanbul", region: "İstanbul", countryCode: "TR" },
    profiles: [
      { network: "LinkedIn", username: "ad-soyad", url: "https://www.linkedin.com/in/ad-soyad" },
      { network: "GitHub", username: "adsoyad", url: "https://github.com/adsoyad" },
    ],
  },
  work: [
    {
      name: "Şirket Adı",
      position: "Unvan / Pozisyon",
      location: "İstanbul, Türkiye",
      url: "https://sirket.example.com",
      startDate: "2022-03",
      endDate: "2025-01",
      summary: "Rolün 1-2 cümlelik özeti: sorumluluk kapsamı ve ekip büyüklüğü.",
      highlights: [
        "Eylem fiiliyle başlayan, sonucu rakamla veren başarı cümlesi.",
        "İkinci somut başarı — mümkünse ölçülebilir bir etkiyle.",
      ],
    },
  ],
  education: [
    {
      institution: "Üniversite Adı",
      studyType: "Lisans",
      area: "Bilgisayar Mühendisliği",
      score: "3.4 / 4.0",
      startDate: "2015-09",
      endDate: "2019-06",
      courses: ["Öne çıkan ders, tez konusu veya onur listesi gibi opsiyonel notlar."],
    },
  ],
  skills: [
    { name: "Diller & Framework", keywords: ["TypeScript", "React", "Node.js"] },
    { name: "Araçlar & Platform", keywords: ["AWS", "Docker", "PostgreSQL"] },
  ],
  languages: [
    { language: "Türkçe", fluency: "Ana dil" },
    { language: "İngilizce", fluency: "İleri (C1)" },
  ],
  projects: [
    {
      name: "Proje Adı",
      entity: "Bağlam (kişisel, şirket içi, açık kaynak…)",
      url: "https://proje.example.com",
      startDate: "2023-01",
      endDate: "2023-06",
      description: "Projenin ne olduğunu ve senin katkını anlatan 1-2 cümle.",
      highlights: ["Somut sonuç veya öğrenilen teknoloji."],
      keywords: ["Next.js", "PostgreSQL"],
    },
  ],
  certificates: [
    { name: "Sertifika Adı", issuer: "Veren Kurum", date: "2024-05", url: "https://sertifika.example.com" },
  ],
  awards: [
    { title: "Ödül Adı", awarder: "Veren Kurum", date: "2023-11", summary: "Ödülün neden verildiğine dair kısa açıklama." },
  ],
  publications: [
    { name: "Yayın / Makale Başlığı", publisher: "Yayıncı veya Konferans", releaseDate: "2022-10", url: "https://yayin.example.com" },
  ],
  volunteer: [
    {
      organization: "Gönüllü Olunan Kurum",
      position: "Rol",
      startDate: "2020-01",
      endDate: "2021-12",
      summary: "Gönüllü katkının kısa açıklaması.",
      highlights: ["Somut katkı veya sonuç."],
    },
  ],
  interests: [{ name: "İlgi Alanı", keywords: ["Alt konu", "Alt konu"] }],
  references: [
    { name: "Referans Ad Soyad — Unvan, Şirket", reference: "İstenirse iletişim bilgisi veya 'Talep üzerine sunulur'." },
  ],
  meta: { version: "v1.0.0" },
} as const;

const INSTRUCTIONS: Record<Locale, string> = {
  tr: `Sana bir özgeçmiş (CV) vereceğim — aşağıya metin olarak yapıştırabilir ya da dosya (PDF/Word) olarak ekleyebilirim. Görevin onu, aşağıda örneği verilen JSON Resume biçimine birebir çevirmek.

Kurallar:
- Yalnızca metinde AÇIKÇA yazan bilgileri kullan. Bilgi uydurma, tahmin etme.
- Bir bölüm veya alan yoksa onu tamamen atla (boş bırakma, uydurma).
- Tarihleri ISO biçimiyle yaz: "YYYY", "YYYY-MM" ya da "YYYY-MM-DD". Hâlâ devam eden bir işte endDate'i hiç yazma.
- Alan adlarını değiştirme; örnekteki adları aynen kullan (iş için name=şirket, position=unvan; eğitim için institution=okul, area=bölüm).
- Her iş/gönüllü başarısını highlights dizisinde ayrı bir madde olarak yaz.
- Çıktı olarak SADECE geçerli tek bir JSON nesnesi ver. Açıklama, başlık, markdown veya çit (\`\`\`) EKLEME.

Doldurulacak yapının örneği (alanları benim CV bilgilerimle değiştir, olmayanları çıkar):`,
  en: `I will give you a résumé (CV) — either pasted as text below or attached as a file (PDF/Word). Your task is to convert it exactly into the JSON Resume format shown below.

Rules:
- Use ONLY information explicitly present in the text. Do not invent or guess.
- If a section or field is missing, omit it entirely (do not leave it blank or fabricate it).
- Write dates in ISO form: "YYYY", "YYYY-MM" or "YYYY-MM-DD". For an ongoing role, omit endDate.
- Do not rename fields; use the exact names from the example (for work name=company, position=title; for education institution=school, area=field).
- Put each work/volunteer achievement as a separate item in the highlights array.
- Output ONLY a single valid JSON object. Do not add explanation, headings, markdown or fences (\`\`\`).

Example of the structure to fill (replace fields with my CV data, drop the ones that don't apply):`,
};

const CV_PLACEHOLDER: Record<Locale, string> = {
  tr: "\n\nÇevireceğin CV (aşağıda metin olarak ya da eklediğim dosyada):\n",
  en: "\n\nThe CV to convert (below as text, or in the file I attached):\n",
};

/**
 * AI aracına yapıştırılacak, talimat + şablonu birleştiren tam istem metni.
 * Şablon girintisiz (compact) serileştirilir: AI için anlamı birebir aynıdır ama
 * ~100 satırlık dev bir blok yerine tek satırda durur, kopyalanan metin çok kısalır.
 */
export function buildAiImportPrompt(locale: Locale): string {
  const template = JSON.stringify(AI_IMPORT_TEMPLATE);
  return `${INSTRUCTIONS[locale]}\n\n${template}${CV_PLACEHOLDER[locale]}`;
}
