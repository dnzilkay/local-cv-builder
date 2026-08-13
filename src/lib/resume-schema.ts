import { z } from "zod";
import { SAFE_TEXT_MAX_LENGTH, SHORT_TEXT_MAX_LENGTH } from "@/lib/limits";
import { BLOCK_KINDS, FONT_IDS, WIZARD_EXTRA_KINDS } from "@/types/resume";

const safeText = z.string().max(SAFE_TEXT_MAX_LENGTH);
const shortText = z.string().max(SHORT_TEXT_MAX_LENGTH);
const id = z.string().min(1).max(120);
const color = z.string().regex(/^#[0-9a-fA-F]{6}$/);

const timelineItemSchema = z.object({
  id,
  title: shortText,
  organization: shortText,
  location: shortText,
  locationAlign: z.enum(["left", "right"]).optional(),
  startDate: shortText,
  endDate: shortText,
  url: shortText,
  description: safeText,
  highlights: z.array(safeText).max(40),
});

const tagGroupSchema = z.object({
  id,
  label: shortText,
  tags: z.array(shortText).max(120),
});

const pairItemSchema = z.object({
  id,
  name: shortText,
  detail: safeText,
  meta: shortText,
  url: shortText,
});

const bulletItemSchema = z.object({ id, text: safeText });
// İkon kimliği serbest metin olarak saklanır: listeden çıkarılmış bir ikon eski
// belgeyi doğrulamada düşürmemeli, yalnızca çizilmemelidir.
const achievementItemSchema = z.object({
  id,
  title: shortText,
  text: safeText,
  icon: z.string().max(24).default(""),
});

const blockContentSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("text"), text: safeText }),
  z.object({ kind: z.literal("timeline"), items: z.array(timelineItemSchema).max(60) }),
  z.object({ kind: z.literal("tags"), groups: z.array(tagGroupSchema).max(40) }),
  z.object({ kind: z.literal("pairs"), pairs: z.array(pairItemSchema).max(80) }),
  z.object({ kind: z.literal("bullets"), bullets: z.array(bulletItemSchema).max(80) }),
  z.object({
    kind: z.literal("achievements"),
    items: z.array(achievementItemSchema).max(24),
    // Eski belgelerde bu alan yok; varsayılan olmadan okuma başarısız olurdu.
    columns: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(2),
  }),
]);

const blockStyleSchema = z.object({
  fontSizeDelta: z.number().min(-3).max(6).optional(),
  spaceBefore: z.number().min(0).max(60).optional(),
  itemGap: z.number().min(0).max(40).optional(),
  headingVisible: z.boolean().optional(),
  columns: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
  tagStyle: z.enum(["inline", "pill", "outline", "grid", "list", "stacked"]).optional(),
  pairStyle: z.enum(["text", "meter", "dots", "list", "stacked", "colon", "plain", "pill"]).optional(),
  headingIcon: z.enum(["profile", "experience", "skills", "languages", "certificate", "education"]).optional(),
  entryOrder: z.enum(["titleFirst", "organizationFirst", "titleOrganizationInline", "organizationTitleInline"]).optional(),
  pageBreakBefore: z.boolean().optional(),
});

export const blockSchema = z.object({
  id,
  title: shortText,
  visible: z.boolean(),
  column: z.enum(["full", "main", "side"]),
  style: blockStyleSchema,
  content: blockContentSchema,
});

const contactFieldSchema = z.object({
  id,
  label: shortText,
  value: shortText,
  href: shortText,
  linkMode: z.enum(["auto", "none", "custom"]).optional(),
  visible: z.boolean(),
});

export const themeSchema = z.object({
  fontId: z.enum(FONT_IDS),
  typographyProfile: z.enum(["standard", "editorial"]).default("standard"),
  baseFontSize: z.number().min(7.5).max(14),
  lineHeight: z.number().min(1).max(2),
  headingScale: z.number().min(1).max(2),
  headlineScale: z.number().min(0.8).max(2).default(1.05),
  headlineItalic: z.boolean().default(false),
  sectionGap: z.number().min(0).max(40),
  itemGap: z.number().min(0).max(30),
  accent: color,
  textColor: color,
  mutedColor: color,
  headingStyle: z.enum(["plain", "caps", "caps-rule", "rule", "underline", "short-rule", "caps-short-rule"]),
  headingColored: z.boolean(),
  bulletChar: z.string().max(4),
  dateAlign: z.enum(["left", "right", "inline", "below"]),
  linkUnderline: z.boolean(),
  // Sonradan eklenen alanlar varsayılanla tanımlanır; aksi hâlde kayıtlı belgeler elenir.
  sidebarBackground: color.nullable().default(null),
  sidebarSide: z.enum(["left", "right"]).default("right"),
  sidebarTextColor: color.nullable().default(null),
  headingAlign: z.enum(["left", "center"]).default("left"),
  headingBackground: z.boolean().default(false),
  headingBackgroundColor: color.nullable().default(null),
  headingBackgroundTextColor: color.nullable().default(null),
  headingAccentBar: z.boolean().default(false),
  nameCase: z.enum(["normal", "upper"]).default("normal"),
  headerColored: z.boolean().default(false),
  contactLayout: z.enum(["inline", "stacked", "grid", "grid3"]).default("inline"),
  contactIconsColored: z.boolean().default(false),
  headerBand: color.nullable().default(null),
  headerBandTextColor: color.nullable().default(null),
  headerPattern: z.enum(["none", "diagonal"]).default("none"),
  timelineMarker: z.enum(["none", "line"]).default("none"),
  timelineLocationAlign: z.enum(["item", "left", "right"]).default("item"),
  tagStyle: z.enum(["inline", "pill", "outline", "grid", "list", "stacked"]).default("inline"),
  pairStyle: z.enum(["text", "meter", "dots", "list", "stacked", "colon", "plain", "pill"]).default("text"),
  organizationColored: z.boolean().default(false),
  organizationItalic: z.boolean().default(false),
  entryOrder: z.enum(["titleFirst", "organizationFirst", "titleOrganizationInline", "organizationTitleInline"]).default("titleFirst"),
});

export const pageSchema = z.object({
  size: z.enum(["a4", "letter"]),
  margins: z.object({
    top: z.number().min(8).max(40),
    right: z.number().min(8).max(40),
    bottom: z.number().min(8).max(40),
    left: z.number().min(8).max(40),
  }),
  columns: z.union([z.literal(1), z.literal(2)]),
  sideColumnRatio: z.number().min(0.2).max(0.5),
  columnGap: z.number().min(2).max(20),
  maxPages: z.number().int().min(1).max(10),
});

export const wizardStateSchema = z.object({
  version: z.literal(1).default(1),
  step: z.number().int().min(0).max(8).default(0),
  panel: z.number().int().min(0).max(20).default(0),
  completed: z.boolean().default(false),
  noExperience: z.boolean().default(false),
  selectedExtras: z.array(z.enum(WIZARD_EXTRA_KINDS)).max(WIZARD_EXTRA_KINDS.length).default([]),
  photoPreference: z.enum(["undecided", "with", "without"]).default("undecided"),
});

/**
 * Portre yalnızca kendi ürettiğimiz raster biçimlerde kabul edilir. SVG'ye izin
 * verilmez: içine betik gömülebildiği için içe aktarılan bir belge üzerinden
 * saldırı yüzeyi açardı.
 */
export const PHOTO_MAX_BYTES = 900_000;

const photoSchema = z.object({
  // Boş bırakılabilir: portre alanı, içinde görsel olmadan da yerleşim taşır.
  dataUrl: z
    .string()
    .max(PHOTO_MAX_BYTES)
    .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/)
    .nullable(),
  shape: z.enum(["square", "rounded", "circle", "portrait", "portrait-rounded"]),
  size: z.number().min(15).max(45),
  position: z.enum(["left", "right", "side"]),
});

export const headerSchema = z.object({
  fullName: shortText,
  headline: shortText,
  fields: z.array(contactFieldSchema).max(20),
  align: z.enum(["left", "center"]),
  nameSizeDelta: z.number().min(-4).max(18),
  showHeadline: z.boolean(),
  headlineLayout: z.enum(["below", "inline"]).default("below"),
  showContactIcons: z.boolean().default(false),
  separator: z.string().max(6),
  // Sonradan eklenen alanlar varsayılanla tanımlanır: aksi hâlde daha önce
  // kaydedilmiş belgeler doğrulamadan geçemez ve kullanıcı belgesini kaybeder.
  photo: photoSchema.nullable().default(null),
  column: z.enum(["full", "main", "side", "side-if-no-photo"]).default("full"),
});

export const resumeDocumentSchema = z.object({
  schemaVersion: z.literal(2),
  id,
  title: z.string().min(1).max(160),
  locale: z.enum(["tr", "en"]),
  targetRole: shortText,
  createdAt: z.string(),
  updatedAt: z.string(),
  header: headerSchema,
  blocks: z.array(blockSchema).max(40),
  theme: themeSchema,
  page: pageSchema,
  jobDescription: safeText,
  // Eski v2 belgeler bu alanı taşımaz; migration sırasında güvenle `null` alırlar.
  wizard: wizardStateSchema.nullable().default(null),
});

export const profileRecordSchema = z.object({
  id,
  name: z.string().min(1).max(160),
  createdAt: z.string(),
  updatedAt: z.string(),
  document: resumeDocumentSchema,
});

export const templatePackageSchema = z.object({
  id,
  name: z.string().min(1).max(120),
  description: shortText.optional(),
  theme: themeSchema,
  page: pageSchema,
  header: headerSchema.partial({ fullName: true, headline: true }).extend({
    // Şablon portrenin yerleşimini taşır, görselin kendisini değil.
    photo: photoSchema.omit({ dataUrl: true }).nullable(),
  }),
  blockOutline: z
    .array(
      z.object({
        title: shortText,
        column: z.enum(["full", "main", "side"]),
        style: blockStyleSchema,
        kind: z.enum(BLOCK_KINDS),
      }),
    )
    .max(40),
});

export type ResumeDocumentInput = z.input<typeof resumeDocumentSchema>;
