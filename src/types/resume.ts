export type Locale = "tr" | "en";

/**
 * Blok tipleri. Sabit "bölüm" listesi yerine jenerik yapılar tanımlanır; kullanıcı
 * bir bloğa istediği başlığı verip istediği sıraya ve sütuna yerleştirebilir.
 */
export const BLOCK_KINDS = ["text", "timeline", "tags", "pairs", "bullets"] as const;
export type BlockKind = (typeof BLOCK_KINDS)[number];

/** Bloğun hangi sütunda aktığı. Tek sütunlu düzende hepsi `full` gibi davranır. */
export type ColumnSlot = "full" | "main" | "side";

export type TimelineItem = {
  id: string;
  title: string;
  organization: string;
  location: string;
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

export type BlockContent =
  | TimelineBlock
  | TextBlock
  | TagsBlock
  | PairsBlock
  | BulletsBlock;

/** Blok başına isteğe bağlı tipografi geçersiz kılmaları. Boş alanlar temadan miras alınır. */
export type BlockStyle = {
  fontSizeDelta?: number;
  spaceBefore?: number;
  itemGap?: number;
  headingVisible?: boolean;
  columns?: 1 | 2;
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
  visible: boolean;
};

/**
 * Başlık portresi. Görsel, belgeyle birlikte taşınabilsin diye data URL olarak
 * saklanır; yükleme sırasında yeniden boyutlandırıldığı için birkaç on kilobayttır.
 */
export type HeaderPhoto = {
  dataUrl: string;
  shape: "square" | "rounded" | "circle";
  /** Kenar uzunluğu, mm. */
  size: number;
  position: "left" | "right";
};

export type HeaderSettings = {
  fullName: string;
  headline: string;
  fields: ContactField[];
  align: "left" | "center";
  nameSizeDelta: number;
  showHeadline: boolean;
  separator: string;
  photo: HeaderPhoto | null;
};

export const FONT_IDS = ["inter", "carlito", "source-serif-4"] as const;
export type FontId = (typeof FONT_IDS)[number];

export type HeadingStyle = "plain" | "caps" | "rule" | "underline";

export type Theme = {
  fontId: FontId;
  /** pt cinsinden gövde metni boyutu. */
  baseFontSize: number;
  lineHeight: number;
  /** Gövde boyutuna göre başlık ölçeği. */
  headingScale: number;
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
  dateAlign: "right" | "inline";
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
  headingAlign: "left" | "center";
  /** Doğruysa bölüm başlıkları vurgu renginde bir şerit üzerine yazılır. */
  headingBackground: boolean;
  nameCase: "normal" | "upper";
  contactLayout: "inline" | "stacked";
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

export type ProjectManifest = {
  format: "localcv-project";
  version: 2;
  documentId: string;
  exportedAt: string;
};

export type TemplateManifest = {
  format: "localcv-template";
  version: 2;
  id: string;
  name: string;
};

/** Şablon = tema + sayfa düzeni + blok iskeleti (içerik olmadan). */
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
