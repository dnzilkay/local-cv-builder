# Local CV Builder

Sunucusuz, tamamen tarayıcıda çalışan, ATS uyumlu ve açık kaynak CV oluşturucu.
Odak noktası editör: bölümleri sen adlandırır, sen sıralar, sen yerleştirirsin;
sayfa düzeni ve tipografi tek tek ayarlanabilir, önizleme ile PDF birebir aynıdır.

## Öne çıkanlar

- **Blok tabanlı editör.** Sabit bölüm listesi yok. Her blok kullanıcı tarafından
  adlandırılır, sürüklenerek sıralanır, gizlenir, çoğaltılır ve beş içerik tipinden
  birine dönüştürülür (serbest metin, zaman çizelgesi, etiket grupları, ad–detay
  listesi, madde listesi). Fare, dokunmatik veya kalemle sıralama yapılabilir; klavye
  düğmeleri alternatif olarak kalır. Tip değiştirilirse mevcut metin en yakın alana taşınır.
- **On hazır şablon.** Galeri altı fotoğrafsız ve dört fotoğraflı görünüm olarak
  ayrılır. Şablon uygulamak yazılan metni veya bölüm sırasını değiştirmez;
  yalnızca görünümü ve sütun dağılımını günceller ve tek adımda geri alınır.
- **İsteğe bağlı portre.** Başlık alanına fotoğraf eklenebilir (daire/yuvarlak/kare,
  sol veya sağ, boyutu ayarlanır). Görsel kareye kırpılıp küçültülerek belgeye gömülür,
  PDF'e gerçek görsel olarak yazılır ve ATS panelinde hangi ülkelerde önerilmediği
  belirtilir.
- **Gerçek sayfa denetimi.** İçerik A4/Letter sayfalarına ölçülerek bölünür; sayfa
  sayısı, son sayfadaki boşluk ve taşmayı başlatan bölüm anlık gösterilir.
  "Hedefe sığdır", metne dokunmadan tipografiyi ve kenar boşluklarını ölçekler.
- **Ayarlanabilir tipografi.** Yazı ailesi, gövde boyutu, satır aralığı, başlık
  ölçeği, bölüm/öğe aralıkları, başlık stili, madde işareti, renkler, kenar
  boşlukları, tek veya iki sütun; ayrıca Sıkı/Dengeli/Ferah hızlı yoğunluk
  seçimleri ve blok başına boyut ve aralık geçersiz kılma.
- **WYSIWYG PDF.** PDF, önizlemenin ekran görüntüsü değildir: ölçüm katmanından
  okunan gerçek metin satırları `pdf-lib` ile yazılır. Çıktı seçilebilir, aranabilir
  ve doğru okuma sırasındadır; bağlantılar tıklanabilir kalır.
- **Açıklanabilir ATS değerlendirmesi.** Ayrıştırılabilirlik puanı, üretilen PDF'in
  metin katmanı `pdf.js` ile geri okunarak hesaplanır — tahmin değil, ölçüm. Hedef
  ilanda eksik kalan ifadeler, kullanıcı onayıyla tek tıkla yetkinliklere eklenebilir.
- **Yerel ve gizli.** Hesap, sunucu, analitik veya ağ isteği yok. Belgeler
  tarayıcının IndexedDB alanında tutulur. Tek CV veya bütün arşiv sürümlü JSON
  yedeği olarak indirilebilir ve başka bir tarayıcıda mevcut belgelerin üzerine
  yazmadan geri yüklenebilir.
- **Türkçe ve İngilizce arayüz.** Ana sayfa, belge listesi ve editör seçilen dilde
  çalışır. Editörde belge dili değiştirildiğinde arayüz de anında değişir; kullanıcının
  yazdığı CV metni otomatik çevrilmez.
- **İlana özel varyantlar.** Mevcut CV korunarak hedef pozisyon ve ilan metniyle
  bağımsız bir kopya oluşturulur; içerik ve bölüm görünürlüğü her varyantta ayrı
  düzenlenebilir.
- **JSON Resume uyumu.** Standart `resume.json` dosyaları içe ve dışa aktarılabilir.
  Ekosistem araçları standart alanları okurken Local CV Builder’a özgü tema, düzen
  ve görünürlük bilgileri şemanın izin verdiği bir uzantıda kayıpsız korunur.

## Çalıştırma

```bash
npm install
npm run dev
```

`predev` adımı `scripts/build-fonts.mjs` betiğini çalıştırır: Fontsource paketlerindeki
woff2 alt kümelerini `public/fonts/` altına kopyalar ve PDF'e gömmek için TTF
karşılıklarını üretir. Bu çıktı sürüm denetimine girmez, her kurulumda yeniden üretilir.

Kalite kontrolleri:

```bash
npm test && npm run typecheck && npm run lint && npm run build
```

Uzun içeriğin önizlemeden indirilen PDF'in metin katmanına eksiksiz geçtiğini
Chromium ile uçtan uca doğrulamak için:

```bash
npx playwright install chromium
npm run test:e2e
```

GitHub Actions, her push ve pull request'te kalite kontrollerini ve bu E2E akışını
çalıştırır; başarısız E2E denemelerinde ekran görüntüsü, video ve trace raporunu
artifact olarak saklar.

## Yayınlama

Uygulama standart bir Next.js dağıtımı olarak yayınlanabilir. Vercel’de proje alan
adı build sırasında otomatik algılanır. Başka bir sağlayıcı kullanılıyorsa canonical,
sitemap, robots ve sosyal paylaşım URL’lerinin doğru alan adına bağlanması için
`SITE_URL` tanımlanmalıdır:

```bash
SITE_URL=https://cv.example.com npm run build
npm run start
```

Yayın öncesi kontrol listesi:

- Node.js 24 ile `npm ci` çalıştırılır.
- `npm run typecheck`, `npm run lint`, `npm test` ve `npm run build` başarıyla tamamlanır.
- Üretim alanında `/robots.txt`, `/sitemap.xml`, `/manifest.webmanifest`, `/llms.txt`
  ve `/opengraph-image` yanıtları kontrol edilir.
- PWA ikonları ve service worker tarayıcının Application panelinden doğrulanır.
- Ana sayfa, şablonlar, gizlilik ve bulunamadı sayfası mobil/masaüstünde gözden geçirilir.

Uygulama yönlendirmeleri ve güvenlik başlıkları `next.config.ts` üzerinden taşınır;
Vercel’e özel bir çalışma zamanı bağımlılığı yoktur.

## Mimari

| Katman | Dosya | Sorumluluk |
| --- | --- | --- |
| Veri modeli | `src/types/resume.ts` | Blok, tema, sayfa düzeni tipleri |
| Doğrulama | `src/lib/resume-schema.ts`, `src/lib/migrate.ts` | Zod şeması ve v1 → v2 taşıma |
| Yedekleme | `src/lib/backup.ts` | Sürümlü JSON dışa/içe aktarma ve sınır kontrolleri |
| JSON Resume | `src/lib/json-resume.ts` | Standart alan eşleme, doğrulama ve kayıpsız uzantı |
| Şablonlar | `src/lib/templates/presets.ts` | Hazır düzenler; kod değil veri |
| Yerleşim | `src/lib/layout/atoms.ts` | Belgeyi bölünemez atomlara ayırır |
| Sayfalama | `src/lib/layout/paginate.ts` | Saf, test edilebilir sayfa bölme |
| Ölçüm | `src/components/preview/useResumeLayout.ts` | Gizli katmanda gerçek yükseklikleri okur |
| PDF | `src/lib/pdf/` | Satır kutusu çıkarımı, font gömme, çizim |
| ATS | `src/lib/ats.ts` | Ayrıştırılabilirlik, içerik ve ilan eşleşmesi |

Satır kırma kararı tarayıcıya bırakılır: aynı yazı tipiyle ölçülen satırlar PDF'e
olduğu gibi yazıldığı için önizleme ile çıktı zamanla ayrışmaz. Sayfalama mantığı
DOM'dan bağımsız saf bir fonksiyondur ve birim testlerle korunur.

Hazır şablonlar da kod değil veridir: hepsi tek dosyada aynı `TemplatePackage`
şeklini paylaşır ve testte şemadan geçirilir, dolayısıyla model değiştiğinde bakım
tek yerde yapılır. Belge şeması genişlediğinde yeni alanlar varsayılan değerle
tanımlanır; böylece daha önce kaydedilmiş belgeler doğrulamada elenmez.

### Yazı tipleri

Inter, Carlito (Calibri metrik uyumlu) ve Source Serif 4 — üçü de SIL Open Font
License 1.1. Önizleme woff2 alt kümesini kullanır (varyant başına ~25–35 KB),
PDF'e ise aynı kaynaktan üretilen TTF gömülür ve yalnızca kullanılan glyph'ler
alt kümelenir. Türkçe harfler iki alt kümeye dağıldığı için (`ı ç ö ü` latin,
`ğ ş İ` latin-ext) her metin, harfleri kapsayan dosyaya göre parçalanarak yazılır;
bu ayrım `src/lib/pdf/font-set.ts` içinde kapsüllenmiştir.

## Gizlilik ve güvenlik

Belgeler bu tarayıcının IndexedDB alanında kalır; tercihler dışında
`localStorage` kullanılmaz.

## Lisans

Kaynak kod MIT ([LICENSE](LICENSE)). Paketlenen yazı tipleri OFL-1.1 ile gelir;
lisans metinleri font üretimi sırasında `public/fonts/` altına yazılır.
