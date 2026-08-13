export type Locale = "tr" | "en";

/**
 * Blok tipleri. Sabit "bölüm" listesi yerine jenerik yapılar tanımlanır; kullanıcı
 * bir bloğa istediği başlığı verip istediği sıraya ve sütuna yerleştirebilir.
 */
export const BLOCK_KINDS = ["text", "timeline", "tags", "pairs", "bullets", "achievements"] as const;
export type BlockKind = (typeof BLOCK_KINDS)[number];

/** Bloğun hangi sütunda aktığı. Tek sütunlu düzende hepsi `full` gibi davranır. */
export type ColumnSlot = "full" | "main" | "side";

export type TimelineItem = {
  id: string;
  title: string;
  organization: string;
  location: string;
  locationAlign?: "left" | "right";
  startDate: string;
  endDate: string;
  url: string;
  description: string;
  highlights: string[];
};

export type TagGroup = {
  id: string;
  label: string;
  tags: string[];
};

export type PairItem = {
  id: string;
  name: string;
  detail: string;
  meta: string;
  url: string;
};

export type BulletItem = {
  id: string;
  text: string;
};

/**
 * Izgara hâlinde dizilen kısa başarı kartı. Ticari CV araçlarının "Key
 * Achievements" bölümünün karşılığı: kalın bir başlık ve onu açan birkaç satır.
 * Madde listesinden farkı, yan yana dizilmesi ve başlığın ayrı vurgulanması.
 */
export type AchievementItem = {
  id: string;
  title: string;
  text: string;
  /** Kart ikonunun kimliği; boş dize ikon çizilmeyeceği anlamına gelir. */
  icon: string;
};

export type TimelineBlock = {
  kind: "timeline";
  items: TimelineItem[];
};

export type TextBlock = {
  kind: "text";
  text: string;
};

export type TagsBlock = {
  kind: "tags";
  groups: TagGroup[];
};

export type PairsBlock = {
  kind: "pairs";
  pairs: PairItem[];
};

export type BulletsBlock = {
  kind: "bullets";
  bullets: BulletItem[];
};

export type AchievementsBlock = {
  kind: "achievements";
  items: AchievementItem[];
  /** Satır başına kart sayısı. Yan sütunda dar kaldığı için tek sütuna düşer. */
  columns: 1 | 2 | 3;
};

export type BlockContent =
  | TimelineBlock
  | TextBlock
  | TagsBlock
  | PairsBlock
  | BulletsBlock
  | AchievementsBlock;

/** Blok başına isteğe bağlı tipografi geçersiz kılmaları. Boş alanlar temadan miras alınır. */
export type BlockStyle = {
  fontSizeDelta?: number;
  spaceBefore?: number;
  itemGap?: number;
  headingVisible?: boolean;
  columns?: 1 | 2 | 3;
  /** Etiket bloklarında temanın genel görünümünü bölüm bazında geçersiz kılar. */
  tagStyle?: "inline" | "pill" | "outline" | "grid" | "list" | "stacked";
  /** Dil ve sertifika gibi çift bloklarının görünümünü bölüm bazında belirler. */
  pairStyle?: "text" | "meter" | "dots" | "list" | "stacked" | "colon" | "plain" | "pill";
  /** Bölüm başlığının önünde gösterilecek semantik ikon. */
  headingIcon?: "profile" | "experience" | "skills" | "languages" | "certificate" | "education";
  /** Zaman çizelgesi başlık sırasını bölüm bazında geçersiz kılar. */
  entryOrder?: "titleFirst" | "organizationFirst" | "titleOrganizationInline" | "organizationTitleInline";
  pageBreakBefore?: boolean;
};

export type ResumeBlock = {
  id: string;
  /** Kullanıcının yazdığı başlık. Uygulama hiçbir yerde bunu ezmez. */
  title: string;
  visible: boolean;
  column: ColumnSlot;
  style: BlockStyle;
  content: BlockContent;
};

/** İletişim satırındaki her alan kullanıcı tarafından adlandırılır ve sıralanır. */
export type ContactField = {
  id: string;
  label: string;
  value: string;
  href: string;
  /** Eski belgelerde bulunmayabilir; dolu bir `href` varsa özel, aksi hâlde otomatik kabul edilir. */
  linkMode?: "auto" | "none" | "custom";
  visible: boolean;
};

/**
 * Başlık portresi.
 *
 * Yerleşim ile görsel bilerek ayrılmıştır: `dataUrl` boşken de bir portre alanı
 * tanımlı olabilir. Fotoğraflı bir şablon seçildiğinde şablonun öngördüğü şekil,
 * boyut ve konum belgeye yazılır; kullanıcı fotoğrafını sonradan yüklediğinde
 * şablonun tasarladığı ölçüde görünür.
 *
 * Görsel, belgeyle birlikte taşınabilsin diye data URL olarak saklanır; yükleme
 * sırasında yeniden boyutlandırıldığı için birkaç on kilobayttır.
 */
export type HeaderPhoto = {
  dataUrl: string | null;
  shape: "square" | "rounded" | "circle" | "portrait" | "portrait-rounded";
  /** Kenar uzunluğu, mm. */
  size: number;
  /**
   * Portrenin yeri. `left` ve `right` başlığın içinde hizalar; `side` portreyi
   * başlıktan çıkarıp yan sütunun en üstüne koyar — renkli şeridin tepesinde
   * duran portre yerleşimi budur. Tek sütunlu düzende `side` başlığa geri döner.
   */
  position: "left" | "right" | "side";
};

/** Portre alanı tanımlı ve içinde bir görsel var mı? */
export function hasPortrait(photo: HeaderPhoto | null): photo is HeaderPhoto & { dataUrl: string } {
  return Boolean(photo?.dataUrl);
}

export type HeaderSettings = {
  fullName: string;
  headline: string;
  fields: ContactField[];
  align: "left" | "center";
  nameSizeDelta: number;
  showHeadline: boolean;
  /** Mesleki unvan adın altında mı, aynı satırda mı gösterilir. */
  headlineLayout: "below" | "inline";
  showContactIcons: boolean;
  separator: string;
  photo: HeaderPhoto | null;
  /**
   * Başlığın hangi sütunda aktığı. `full` sayfanın tamamını kaplar ve yan şeridi
   * kendi altından başlamaya zorlar; `main` başlığı geniş sütuna alarak şeridin
   * kâğıdın tepesinden inmesine izin verir; `side` başlığı (ad, unvan, iletişim)
   * doğrudan renkli şeride taşır. `side-if-no-photo` bunun koşullusudur: portre
   * şeride taşınmışsa (zaten bir yüzle açılıyorsa) başlık `main`'de kalır, portre
   * yoksa şeride girer — böylece isim şeritte tek başına portreyle üst üste
   * yığılmaz. Tek sütunlu düzende hepsi yok sayılır.
   */
  column: "full" | "main" | "side" | "side-if-no-photo";
};

export const FONT_IDS = ["inter", "carlito", "source-serif-4"] as const;
export type FontId = (typeof FONT_IDS)[number];

export type HeadingStyle =
  | "plain"
  | "caps"
  | "caps-rule"
  | "rule"
  | "underline"
  | "short-rule"
  | "caps-short-rule";

export type Theme = {
  fontId: FontId;
  /** Metin ağırlığı, harf aralığı ve kayıt hiyerarşisini birlikte yöneten tipografik karakter. */
  typographyProfile: "standard" | "editorial";
  /** pt cinsinden gövde metni boyutu. */
  baseFontSize: number;
  lineHeight: number;
  /** Gövde boyutuna göre başlık ölçeği. */
  headingScale: number;
  /** Gövde boyutuna göre mesleki unvan ölçeği. */
  headlineScale: number;
  /** Mesleki unvanı italik göster. */
  headlineItalic: boolean;
  /** Bloklar arası boşluk, pt. */
  sectionGap: number;
  /** Blok içi öğeler arası boşluk, pt. */
  itemGap: number;
  accent: string;
  textColor: string;
  mutedColor: string;
  headingStyle: HeadingStyle;
  headingColored: boolean;
  bulletChar: string;
  dateAlign: "left" | "right" | "inline" | "below";
  linkUnderline: boolean;

  /*
   * Şablonların birbirinden gerçekten ayrıldığı eksenler. Yazı boyutu ve renk tek
   * başına iki şablonu farklı göstermeye yetmiyor; bir CV'nin karakterini asıl
   * belirleyen şeyler yan sütunun rengi ve tarafı, başlığın hizası ve dolgusu,
   * adın yazımı ile iletişim satırının biçimi.
   */

  /** Yan sütuna çekilen dolgu rengi; `null` ise şerit çizilmez. */
  sidebarBackground: string | null;
  sidebarSide: "left" | "right";
  /** Koyu bir yan şeritte metin okunur kalsın diye ayrı renk. */
  sidebarTextColor: string | null;
  headingAlign: "left" | "center";
  /** Doğruysa bölüm başlıkları vurgu renginde bir şerit üzerine yazılır. */
  headingBackground: boolean;
  /** Bölüm şeridi için vurgu renginden bağımsız, isteğe bağlı zemin rengi. */
  headingBackgroundColor: string | null;
  /** Açık renkli bölüm şeritlerinde kullanılacak isteğe bağlı metin rengi. */
  headingBackgroundTextColor: string | null;
  /** Bölüm başlığının solunda vurgu renginde kısa bir çubuk. */
  headingAccentBar: boolean;
  nameCase: "normal" | "upper";
  /** Ad ve mesleki unvanı vurgu renginde göster. */
  headerColored: boolean;
  contactLayout: "inline" | "stacked" | "grid" | "grid3";
  /** İletişim ikonlarını vurgu renginde göster. */
  contactIconsColored: boolean;
  /** Başlık alanının arkasında kâğıdın kenarına kadar uzanan renkli bant. */
  headerBand: string | null;
  /** Bant üzerindeki metin rengi. */
  headerBandTextColor: string | null;
  /** Başlık bandına eklenen, PDF'de de vektörel üretilen dekoratif doku. */
  headerPattern: "none" | "diagonal";
  /** Zaman çizelgesi kayıtlarının solunda çizgi ve nokta gösterimi. */
  timelineMarker: "none" | "line";
  /** Kayıt konumunu öğe tercihine bırakır veya şablon genelinde sabitler. */
  timelineLocationAlign: "item" | "left" | "right";

  /** Yetkinlikler: virgülle ayrılmış düz metin ya da dolgulu çipler. */
  tagStyle: "inline" | "pill" | "outline" | "grid" | "list" | "stacked";
  /** Dil gibi çiftlerde seviyeyi metin yerine beş kademeli çubukla göster. */
  pairStyle: "text" | "meter" | "dots" | "list" | "stacked" | "colon" | "plain" | "pill";
  /** Kurum adını konumdan ayırıp vurgu renginde yaz. */
  organizationColored: boolean;
  /** Kurum adını klasik özgeçmişlerde italik göster. */
  organizationItalic: boolean;
  /** Kayıt başlığında kurum adı unvanın üstünde mi altında mı. */
  entryOrder: "titleFirst" | "organizationFirst" | "titleOrganizationInline" | "organizationTitleInline";
};

export type PageSize = "a4" | "letter";

export type PageSetup = {
  size: PageSize;
  /** mm cinsinden kenar boşlukları. */
  margins: { top: number; right: number; bottom: number; left: number };
  columns: 1 | 2;
  /** Yan sütunun içerik genişliğine oranı (0.25–0.45). */
  sideColumnRatio: number;
  columnGap: number;
  /** Hedef sayfa sayısı; aşıldığında editör uyarır. */
  maxPages: number;
};

export const WIZARD_EXTRA_KINDS = [
  "projects",
  "certifications",
  "languages",
  "volunteering",
  "publications",
  "awards",
] as const;
export type WizardExtra = (typeof WIZARD_EXTRA_KINDS)[number];

export type WizardState = {
  version: 1;
  /** Sekiz içerik adımı 0–7, kapanış ekranı 8'dir. */
  step: number;
  /** Yoğun bir adım içindeki ekrana sığan alt panel. */
  panel: number;
  completed: boolean;
  noExperience: boolean;
  selectedExtras: WizardExtra[];
  photoPreference: "undecided" | "with" | "without";
};

export type ResumeDocument = {
  schemaVersion: 2;
  id: string;
  title: string;
  locale: Locale;
  targetRole: string;
  createdAt: string;
  updatedAt: string;
  header: HeaderSettings;
  blocks: ResumeBlock[];
  theme: Theme;
  page: PageSetup;
  jobDescription: string;
  /** `null`, belgenin henüz sihirbazla açılmadığını gösterir. */
  wizard: WizardState | null;
};

/**
 * Kaydedilmiş kariyer profili. Belgeden bağımsız, tekrar kullanılabilir bir içerik
 * havuzudur: kullanıcı bilgilerini bir kez girer, sonraki CV'leri bu profilden
 * türetir. İçerik tam bir `ResumeDocument` olarak tutulur; böylece mevcut editör,
 * önizleme ve dışa/içe aktarım aynen yeniden kullanılır. Profil kavramsal olarak bir
 * CV değildir — `name` onu tanıtır, içindeki belgenin başlığından ayrıdır.
 */
export type ProfileRecord = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  document: ResumeDocument;
};

export type AtsIssue = {
  id: string;
  level: "success" | "warning" | "error";
  category: "parseability" | "content" | "match" | "layout";
  message: string;
  suggestion?: string;
};

export type AtsResult = {
  overall: number;
  parseability: number;
  content: number;
  match: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  issues: AtsIssue[];
};

/**
 * Şablon = tema + sayfa düzeni + bloklar için yerleşim önerileri.
 * Belgedeki bölüm sırasını veya içeriği belirlemez.
 */
export type TemplatePackage = {
  id: string;
  name: string;
  /** Galeride şablonun ne işe yaradığını anlatan tek cümle. */
  description?: string;
  theme: Theme;
  page: PageSetup;
  header: Omit<HeaderSettings, "fullName" | "headline" | "photo"> & {
    fullName?: string;
    headline?: string;
    /** Şablon yalnızca portrenin yerleşimini taşır, görselin kendisini değil. */
    photo: Omit<HeaderPhoto, "dataUrl"> | null;
  };
  blockOutline: Array<Pick<ResumeBlock, "title" | "column" | "style"> & { kind: BlockKind }>;
};
