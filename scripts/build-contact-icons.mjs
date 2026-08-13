#!/usr/bin/env node
/**
 * Marka iletişim ikonlarının SVG yollarını `simple-icons` paketinden okuyup
 * `src/lib/contact-icon-paths.ts` dosyasını üretir.
 *
 * Neden üretilen bir dosya: `simple-icons` üç binden fazla ikon taşır ve
 * tamamını çalışma zamanına bağlamak paketi gereksiz büyütür. Burada yalnızca
 * CV'de kullanılan platformlar seçilip repoya giren küçük bir katalog yazılır;
 * paket yalnızca geliştirme bağımlılığıdır.
 *
 * Neden elle yazılmaz: marka yolları uzun ve rakamla dolu; elle kopyalanan bir
 * `d` verisi sessizce bozuk bir şekil üretir. Kaynaktan üretmek bunu engeller.
 *
 * Çıktı repoya girer; ikon eklemek için aşağıdaki listeye satır ekleyip
 * `node scripts/build-contact-icons.mjs` çalıştırmak yeterlidir.
 *
 * Lisans: simple-icons verisi CC0-1.0 (kamu malı) olarak dağıtılır.
 */
import { writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as simpleIcons from "simple-icons";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outFile = join(root, "src", "lib", "contact-icon-paths.ts");

/**
 * Katalogdaki her satır: bizim tür adımız → `simple-icons` dışa aktarım adı.
 *
 * LinkedIn burada yoktur: marka sahibinin talebi üzerine `simple-icons`
 * deposundan kaldırılmıştır. İşaret elle tutulan `contact-icon-extras.ts`
 * kataloğundan birleştirilir.
 */
const BRANDS = {
  github: "siGithub",
  youtube: "siYoutube",
  x: "siX",
  instagram: "siInstagram",
  facebook: "siFacebook",
  gitlab: "siGitlab",
  stackoverflow: "siStackoverflow",
  medium: "siMedium",
  behance: "siBehance",
  dribbble: "siDribbble",
  telegram: "siTelegram",
  whatsapp: "siWhatsapp",
  discord: "siDiscord",
  twitch: "siTwitch",
  kaggle: "siKaggle",
  orcid: "siOrcid",
  bluesky: "siBluesky",
  threads: "siThreads",
  substack: "siSubstack",
  xing: "siXing",
  indeed: "siIndeed",
};

const missing = [];
const entries = [];

for (const [kind, exportName] of Object.entries(BRANDS)) {
  const icon = simpleIcons[exportName];
  if (!icon?.path) {
    missing.push(`${kind} (${exportName})`);
    continue;
  }
  entries.push({ kind, title: icon.title, path: icon.path });
}

if (missing.length > 0) {
  console.error(`simple-icons içinde bulunamadı: ${missing.join(", ")}`);
  process.exit(1);
}

entries.sort((a, b) => a.kind.localeCompare(b.kind));

const paths = entries
  .map(({ kind, title, path }) => `  /** ${title} */\n  ${kind}: "${path}",`)
  .join("\n");

const titles = entries.map(({ kind, title }) => `  ${kind}: "${title}",`).join("\n");

const file = `// Bu dosya üretilmiştir — elle düzenlemeyin.
// Kaynak: simple-icons (CC0-1.0). Yeniden üretmek için:
//   node scripts/build-contact-icons.mjs

/**
 * Marka iletişim simgelerinin SVG yolları. Hepsi 24×24 görünüm kutusunda ve
 * dolgu ile çizilir (marka işaretleri konturla değil dolguyla tanımlıdır).
 */
export const BRAND_ICON_PATHS = {
${paths}
} as const;

export type BrandIconKind = keyof typeof BRAND_ICON_PATHS;

/**
 * Platformların yazılı adları. Marka adları özel isimdir; iki dilde de aynı
 * yazıldığı için yerelleştirilmez ve kaynaktan alınır (elle yazılan bir liste
 * zamanla adlandırma değişikliklerini kaçırırdı — "Twitter" → "X" gibi).
 */
export const BRAND_ICON_TITLES: Record<BrandIconKind, string> = {
${titles}
};
`;

await writeFile(outFile, file, "utf8");
console.log(`${entries.length} marka simgesi yazıldı → ${outFile}`);
