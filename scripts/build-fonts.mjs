#!/usr/bin/env node
/**
 * Fontsource paketlerindeki woff2 alt kümelerini `public/fonts/` altına kopyalar ve
 * PDF gömme için TTF karşılıklarını üretir.
 *
 * Neden gerekli: tarayıcı önizlemesi woff2 ile en küçük indirmeyi ister, PDF
 * biçimi ise woff2 kabul etmez (pdf-lib gömse bile görüntüleyici glyph tablosunu
 * okuyamaz). İki biçim aynı kaynaktan üretildiği için metrikler birebir aynıdır,
 * yani önizleme ile PDF çıktısı hizalı kalır.
 *
 * Çıktı repoya girmez; `predev` ve `prebuild` adımlarında yeniden üretilir.
 */
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { decompress } from "wawoff2";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "public", "fonts");

/** Üç aile de OFL-1.1 lisanslıdır ve Türkçe için gerekli tüm glyph'leri kapsar. */
const FAMILIES = [
  { id: "inter", pkg: "@fontsource/inter", cssFamily: "Inter", fallback: "sans-serif" },
  { id: "carlito", pkg: "@fontsource/carlito", cssFamily: "Carlito", fallback: "sans-serif" },
  { id: "source-serif-4", pkg: "@fontsource/source-serif-4", cssFamily: "Source Serif 4", fallback: "serif" },
];

const SUBSETS = ["latin", "latin-ext"];
const VARIANTS = [
  { weight: 400, style: "normal" },
  { weight: 700, style: "normal" },
  { weight: 400, style: "italic" },
  { weight: 700, style: "italic" },
];

/** Fontsource CSS'inden dosya adı → unicode-range eşlemesini çıkarır. */
async function readUnicodeRanges(pkgDir) {
  const ranges = new Map();
  const cssFiles = (await readdir(pkgDir)).filter((name) => /^(400|700)(-italic)?\.css$/.test(name));
  for (const cssFile of cssFiles) {
    const css = await readFile(join(pkgDir, cssFile), "utf8");
    for (const block of css.split("@font-face")) {
      const file = block.match(/files\/([\w-]+)\.woff2/)?.[1];
      const range = block.match(/unicode-range:\s*([^;]+);/)?.[1]?.trim();
      if (file && range) ranges.set(file, range);
    }
  }
  return ranges;
}

async function main() {
  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });

  const manifest = { generatedAt: new Date().toISOString(), families: [] };
  const cssParts = [
    "/* Bu dosya scripts/build-fonts.mjs tarafından üretilir; elle düzenlemeyin. */",
  ];

  for (const family of FAMILIES) {
    const pkgDir = join(root, "node_modules", family.pkg);
    if (!existsSync(pkgDir)) throw new Error(`${family.pkg} kurulu değil. Önce npm install çalıştırın.`);

    const ranges = await readUnicodeRanges(pkgDir);
    const licence = await readFile(join(pkgDir, "LICENSE"), "utf8").catch(() => "");
    const entry = { id: family.id, cssFamily: family.cssFamily, fallback: family.fallback, variants: [] };

    for (const subset of SUBSETS) {
      for (const { weight, style } of VARIANTS) {
        const base = `${family.id}-${subset}-${weight}-${style}`;
        const source = join(pkgDir, "files", `${base}.woff2`);
        if (!existsSync(source)) throw new Error(`Beklenen font dosyası yok: ${source}`);

        const woff2 = await readFile(source);
        const ttf = Buffer.from(await decompress(woff2));
        await writeFile(join(outDir, `${base}.woff2`), woff2);
        await writeFile(join(outDir, `${base}.ttf`), ttf);

        const unicodeRange = ranges.get(base) ?? "";
        entry.variants.push({
          subset,
          weight,
          style,
          unicodeRange,
          woff2: `/fonts/${base}.woff2`,
          ttf: `/fonts/${base}.ttf`,
          ttfBytes: ttf.length,
        });

        cssParts.push(
          [
            "@font-face {",
            `  font-family: '${family.cssFamily}';`,
            `  font-style: ${style};`,
            `  font-weight: ${weight};`,
            "  font-display: swap;",
            `  src: url('/fonts/${base}.woff2') format('woff2');`,
            unicodeRange ? `  unicode-range: ${unicodeRange};` : "",
            "}",
          ]
            .filter(Boolean)
            .join("\n"),
        );
      }
    }

    if (licence) await writeFile(join(outDir, `${family.id}.LICENSE.txt`), licence);
    manifest.families.push(entry);
  }

  // CSS, uygulama paketine dahil olsun diye kaynak ağacına yazılır; font dosyalarının
  // kendisi `public/` altında kalır ve yalnızca gerçekten kullanılan alt küme indirilir.
  await writeFile(join(root, "src", "app", "generated-fonts.css"), `${cssParts.join("\n\n")}\n`);
  await writeFile(join(outDir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);

  const totalTtf = manifest.families.reduce(
    (sum, family) => sum + family.variants.reduce((inner, variant) => inner + variant.ttfBytes, 0),
    0,
  );
  console.log(
    `Fontlar hazır: ${manifest.families.length} aile, ${manifest.families[0].variants.length} varyant/aile, ` +
      `toplam TTF ${(totalTtf / 1024 / 1024).toFixed(2)} MiB (istek üzerine yüklenir).`,
  );
}

main().catch((error) => {
  console.error("Font üretimi başarısız:", error.message);
  process.exit(1);
});
