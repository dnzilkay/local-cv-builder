<p align="center">
  <img src="public/logo.svg" alt="Local CV Builder" width="300">
</p>

<h1 align="center">CV’n öne çıksın. Verilerin sende kalsın.</h1>

<p align="center">
  Hesap açmadan, CV verisini bir uygulama sunucusuna göndermeden çalışan,<br>
  ATS uyumlu ve açık kaynak CV oluşturucu.
</p>

<p align="center">
  <a href="https://cvbuilder.dnzilkay.com/"><strong>Canlı dene</strong></a>
  ·
  <a href="#yerelde-çalıştırma">Yerelde çalıştır</a>
  ·
  <a href="README.en.md">English</a>
</p>

<p align="center">
  <a href="https://github.com/dnzilkay/local-cv-builder/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/dnzilkay/local-cv-builder/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://github.com/dnzilkay/local-cv-builder/actions/workflows/e2e.yml"><img alt="E2E" src="https://github.com/dnzilkay/local-cv-builder/actions/workflows/e2e.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/license-MIT-153f34.svg"></a>
</p>

![Local CV Builder ana sayfası ve ürün önizlemesi](docs/images/readme-hero.png)

## Neden farklı?

- **Yerel öncelikli.** CV kayıtları IndexedDB’de tutulur; hesap, davranış
  analitiği veya uzak belge işleme servisi yoktur.
- **Gerçek metin PDF’i.** PDF bir ekran görüntüsü değildir. Metin seçilebilir,
  aranabilir, bağlantılar tıklanabilir ve okuma sırası korunur.
- **Ölçülen ATS çıktısı.** Ayrıştırılabilirlik puanı, oluşturulan PDF’in metin
  katmanı `pdf.js` ile yeniden okunarak hesaplanır.
- **Gördüğün sonuç.** A4/Letter sayfa kırılımları, tipografi ve taşmalar indirme
  öncesinde gerçek zamanlı gösterilir.

![Proje sahibinin izinli portföy verisiyle Local CV Builder editörü](docs/images/readme-editor.png)

## Öne çıkanlar

- Serbest metin, zaman çizelgesi, etiket, ad–detay, madde listesi ve başarı kartı blokları
- ATS Sade, Modern, Kurumsal, Profesyonel Gri ve Klasik olmak üzere kalite matrisiyle ölçülen beş temel şablon
- Portre kırpma, konumlandırma ve PDF’e gerçek görsel olarak gömme
- Tek/çift sütun, renk, yazı tipi, yoğunluk ve blok bazlı görünüm ayarları
- Uzun içerik için ölçülmüş sayfalama ve “hedefe sığdır” yardımı
- Türkçe ve İngilizce arayüz
- İlana özel bağımsız CV varyantları
- JSON Resume içe/dışa aktarma ve sürümlü yerel yedekler
- PDF/JSON CV içe aktarma ve düzenlenebilir bloklara dönüştürme
- PWA kurulumu ve çevrimdışı statik uygulama desteği

![Local CV Builder şablon galerisi](docs/images/readme-templates.png)

## Gizlilik sınırı

```mermaid
flowchart LR
  A["CV / PDF / JSON"] --> B["Tarayıcı içinde işleme"]
  B --> C["IndexedDB"]
  B --> D["PDF ve JSON indirme"]
  B -. "CV içeriği gönderilmez" .-> E["Uygulama belge sunucusu"]
```

Uygulamanın kodu, fontları ve statik dosyaları barındırma sağlayıcısından
indirilir. CV içeriği, içe aktarılan belge, PDF üretimi ve ATS kontrolü tarayıcıda
kalır. E2E gizlilik sözleşmesi testi, sentetik bir CV işaretçisinin başka bir
origin’e gönderilmediğini her pull request’te doğrular.

Daha ayrıntılı açıklama: [Gizlilik sayfası](https://cvbuilder.dnzilkay.com/privacy)
ve [SECURITY.md](SECURITY.md).

## Yerelde çalıştırma

Gereksinim: Node.js 24 ve npm.

```bash
git clone https://github.com/dnzilkay/local-cv-builder.git
cd local-cv-builder
npm ci
npm run dev
```

Uygulama `http://localhost:3000` adresinde açılır. `predev` adımı
`scripts/build-fonts.mjs` betiğini çalıştırarak Fontsource paketlerinden önizleme
için WOFF2, PDF gömme için TTF dosyalarını üretir. Bu çıktılar sürüm denetimine
girmez.

## Kalite kontrolleri

```bash
npm run typecheck
npm run lint
npm test
npm run build

npx playwright install chromium
npm run test:e2e
```

GitHub Actions branch protection için kullanılabilecek iki ayrı check üretir:

- **Typecheck, lint, unit tests and build**
- **E2E (Chromium)** — hata durumunda screenshot, video, trace ve HTML raporu
  artifact olarak saklanır.

`template-quality-matrix.spec.ts`, beş temel şablonu Türkçe/İngilizce,
tek/çift sütun ve kısa/uzun içerik senaryolarında gerçek PDF'e dönüştürür. Önizleme
ve PDF sayfa sayısının eşitliğini; boş sayfa, üst üste binme ve sayfa dışına taşan
metin bulunmadığını otomatik doğrular.

Vercel deployment tamamlandığında ayrı smoke workflow’u public rotaları,
canonical/OG metadata’yı, güvenlik başlıklarını, manifest ikonlarını, service
worker’ı, sitemap ve robots çıktısını preview URL üzerinde doğrular.

## Yayınlama

Vercel, GitHub’a bağlandığında pull request’ler için preview, `main` için
production deployment oluşturur. Başka bir sağlayıcı kullanılıyorsa canonical,
sitemap, robots ve sosyal paylaşım URL’leri için `SITE_URL` tanımlanmalıdır:

```bash
SITE_URL=https://cv.example.com npm run build
npm run start
```

Yayın sonrasında şu yanıtlar 200 dönmelidir:

```text
/
/templates
/privacy
/robots.txt
/sitemap.xml
/manifest.webmanifest
/llms.txt
/llms-full.txt
/opengraph-image
/sw.js
```

Korumalı Vercel preview’larında smoke workflow için repository secret olarak
`VERCEL_AUTOMATION_BYPASS_SECRET` eklenebilir.

## Mimari

| Katman | Kaynak | Sorumluluk |
| --- | --- | --- |
| Veri modeli | `src/types/resume.ts` | Blok, tema ve sayfa düzeni tipleri |
| Doğrulama | `src/lib/resume-schema.ts`, `src/lib/migrate.ts` | Zod şeması ve geriye uyumlu taşıma |
| Yerel veri | `src/lib/db.ts`, `src/lib/backup.ts` | IndexedDB, yedekleme ve geri yükleme |
| JSON Resume | `src/lib/json-resume.ts` | Standart alan eşleme ve kayıpsız uzantı |
| Şablonlar | `src/lib/templates/presets.ts` | Veri tabanlı hazır düzenler |
| Yerleşim | `src/lib/layout/` | Atomlaştırma, ölçüm ve sayfalama |
| PDF | `src/lib/pdf/` | Font gömme, satır kutuları ve çizim |
| ATS | `src/lib/ats.ts` | PDF metin katmanı ve ilan eşleşmesi |

Önizleme ve PDF aynı tarayıcı satır ölçümlerini paylaşır. Sayfalama mantığı
DOM’dan bağımsız saf fonksiyonlarda tutulur ve birim testlerle korunur.

### Yazı tipleri

Inter, Carlito ve Source Serif 4 SIL Open Font License 1.1 ile gelir. Önizleme
WOFF2 alt kümelerini, PDF ise aynı kaynaktan üretilen TTF dosyalarını kullanır.
Türkçe `latin` ve `latin-ext` glyph ayrımı `src/lib/pdf/font-set.ts` içinde
kapsüllenmiştir.

## Katkı ve güvenlik

- Katkı akışı: [CONTRIBUTING.md](CONTRIBUTING.md)
- Güvenlik bildirimi: [SECURITY.md](SECURITY.md)
- Değişiklik geçmişi: [CHANGELOG.md](CHANGELOG.md)
- Üçüncü taraf bildirimleri: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)

Yerleşik ürün demosu, proje sahibinin açık onayıyla yayımlanan kamuya açık
portföy verilerini içerebilir; yalnızca bu demoyu doğrudan doğrulayan testler aynı
veriyi kullanabilir. Diğer yeni issue, test, fixture, log ve katkı ekran
görüntülerinde sentetik CV verisi kullanın.

## Lisans

Kaynak kod [MIT](LICENSE) lisanslıdır. Fontlar ve PDF.js worker bildirimleri
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) içinde açıklanır.
