"use client";

import type { CSSProperties } from "react";
import {
  BadgeCheck,
  Brain,
  BriefcaseBusiness,
  ContactRound,
  Globe2,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  type LucideIcon,
} from "lucide-react";
import {
  contactDisplayValue,
  contactIconKind,
  resolveContactHref,
  type ContactIconKind,
  type GenericIconKind,
} from "@/lib/contact";
import { BRAND_ICONS, isBrandIconKind } from "@/lib/contact-icons";
import { fontStack } from "@/lib/fonts";
import { mmToPt } from "@/lib/layout/units";
import { AchievementIcon } from "@/components/icons/AchievementIcon";
import { portraitInSideColumn, type AtomRender } from "@/lib/layout/atoms";
import {
  hasPortrait,
  type HeaderPhoto,
  type HeaderSettings,
  type PairItem,
  type ResumeDocument,
  type Theme,
} from "@/types/resume";
import { PROFICIENCY_STEPS, proficiencyLevel } from "@/lib/proficiency";

/** Atom çizimi; bloklar, sayfa ayarları ve ATS metni gibi belge alanlarına ihtiyaç duymaz. */
export type AtomViewDocument = Pick<ResumeDocument, "title" | "locale" | "header" | "theme" | "page">;

/**
 * Tema değerlerini CSS değişkenlerine çevirir. Ölçüm katmanı ile sayfa katmanı aynı
 * değişkenleri kullandığı için ikisinin ölçüleri birebir örtüşür.
 */
export function themeVariables(document: ResumeDocument): CSSProperties {
  const { theme, header } = document;
  const editorial = theme.typographyProfile === "editorial";
  return {
    "--cv-font": fontStack(theme.fontId),
    "--cv-size": `${theme.baseFontSize}pt`,
    "--cv-lh": `${theme.lineHeight}`,
    "--cv-accent": theme.accent,
    "--cv-text": theme.textColor,
    "--cv-muted": theme.mutedColor,
    "--cv-heading-size": `${theme.baseFontSize * theme.headingScale}pt`,
    "--cv-headline-size": `${theme.baseFontSize * theme.headlineScale}pt`,
    "--cv-headline-style": theme.headlineItalic ? "italic" : "normal",
    "--cv-name-size": `${theme.baseFontSize + header.nameSizeDelta}pt`,
    "--cv-name-weight": editorial ? "400" : "700",
    "--cv-name-tracking": editorial ? "0.045em" : "-0.01em",
    "--cv-name-line-height": editorial ? "1.05" : "1.15",
    "--cv-heading-color": theme.headingColored ? theme.accent : theme.textColor,
    "--cv-heading-weight": editorial ? "400" : "700",
    "--cv-heading-tracking": editorial ? "0em" : "0.01em",
    "--cv-heading-line-height": editorial ? "1.1" : "1.2",
    "--cv-heading-padding-bottom": editorial ? "0.18em" : "0.25em",
    "--cv-heading-bg": theme.headingBackgroundColor ?? theme.accent,
    "--cv-heading-filled-text": theme.headingBackgroundTextColor ?? "#ffffff",
    "--cv-link-decoration": theme.linkUnderline ? "underline" : "none",
    "--cv-heading-align": theme.headingAlign,
    "--cv-sidebar-bg": theme.sidebarBackground ?? "transparent",
    "--cv-sidebar-text": theme.sidebarTextColor ?? theme.textColor,
    /*
     * Çip renkleri yan sütunun zeminine göre türetilir. `--cv-sidebar-bg`
     * doğrudan kullanılamaz: şerit yokken `transparent` oluyor ve karışım
     * saydam bir renk üretiyor — PDF dolguları alfasız çizildiği için bu,
     * çıktının önizlemeden ayrılması demek. Şerit yoksa kâğıt esas alınır.
     */
    "--cv-chip-base": theme.sidebarBackground ?? "#ffffff",
    /* Şerit varsa onun metin rengi okunur kalmalı; yoksa çip vurgudan türer. */
    "--cv-chip-ink": theme.sidebarTextColor ?? theme.accent,
    "--cv-band-bg": theme.headerBand ?? "transparent",
    "--cv-band-text": theme.headerBandTextColor ?? theme.textColor,
    "--cv-contact-icon-color": theme.contactIconsColored ? theme.accent : "currentColor",
    "--cv-contact-color": editorial ? theme.textColor : theme.mutedColor,
    "--cv-contact-link-color": editorial ? theme.textColor : theme.accent,
    "--cv-contact-size": editorial ? "0.9em" : "1em",
    "--cv-entry-org-color": editorial ? theme.textColor : theme.mutedColor,
    "--cv-entry-org-weight": editorial ? "700" : "400",
    "--cv-entry-org-size": editorial ? "1em" : "0.95em",
    "--cv-entry-title-weight": editorial ? "400" : "700",
    "--cv-entry-title-style": editorial ? "italic" : "normal",
    "--cv-entry-date-color": editorial ? theme.textColor : theme.mutedColor,
    "--cv-entry-date-weight": editorial ? "700" : "400",
    "--cv-entry-place-style": editorial ? "italic" : "normal",
    "--cv-thin-rule-width": editorial ? "0.5pt" : "1px",
  } as CSSProperties;
}

function ContactLine({ header, theme }: { header: HeaderSettings; theme: Theme }) {
  const fields = header.fields.filter((field) => field.visible && field.value.trim());
  if (fields.length === 0) return null;
  const separated = theme.contactLayout === "inline";
  return (
    <p className="cv-contact" data-layout={theme.contactLayout}>
      {fields.map((field, index) => {
        const href = resolveContactHref(field);
        const text = contactDisplayValue(field, header.showContactIcons);
        return (
          <span key={field.id} className="cv-contact-item">
            {/* Yığın düzende ayraç yerine satır sonu kullanılır. */}
            {index > 0 && separated && <span className="cv-sep"> {header.separator} </span>}
            {header.showContactIcons && <ContactIcon kind={contactIconKind(field)} />}
            {/*
             * Bağlantı rengi CSS'ten gelir, satır içi stilden değil: renkli bandın
             * içinde vurgu rengi zeminle aynı tona düşüp iletişim bilgilerini
             * görünmez kılıyordu ve satır içi stil hiçbir kuralla düzeltilemiyordu.
             */}
            {href ? <a href={href}>{text}</a> : text}
          </span>
        );
      })}
    </p>
  );
}

function photoStyle(photo: HeaderPhoto): CSSProperties {
  const width = mmToPt(photo.size);
  const height = photo.shape === "portrait" || photo.shape === "portrait-rounded" ? width * 1.34 : width;
  return { width: `${width}pt`, height: `${height}pt` };
}

/**
 * Platforma bağlı olmayan türlerin çizgi simgeleri. Marka işaretleri buraya
 * girmez; onlar `BRAND_ICONS` içinden dolgu olarak çizilir.
 *
 * LinkedIn `simple-icons` deposunda bulunmadığı için elle tutulan ek katalogdan
 * gelir; önizleme ve PDF tarafında diğer marka işaretleriyle aynı yolu izler.
 */
const genericIcons: Record<GenericIconKind, LucideIcon> = {
  email: Mail,
  phone: Phone,
  location: MapPin,
  web: Globe2,
};

/*
 * İki simge ailesi de PDF'e aynı yoldan gider: `data-vector-icon` işaretli her
 * kutunun SVG yolu okunur ve vektör olarak çizilir. Çizgi mi dolgu mu olduğu
 * hesaplanmış stilden sezilmez, burada açıkça yazılır — sezgi, ölçüm katmanı
 * ile çizim katmanı arasında sessizce ayrışabilecek tek noktaydı.
 */
function ContactIcon({ kind }: { kind: ContactIconKind }) {
  if (isBrandIconKind(kind)) {
    const brand = BRAND_ICONS[kind];
    return (
      <span
        className="cv-contact-icon"
        data-contact-icon={kind}
        data-vector-icon="filled"
        aria-hidden="true"
      >
        <svg viewBox={`0 0 ${brand.viewBox} ${brand.viewBox}`} fill="currentColor" stroke="none">
          <path d={brand.path} />
        </svg>
      </span>
    );
  }

  const Icon = genericIcons[kind];
  return (
    <span
      className="cv-contact-icon"
      data-contact-icon={kind}
      data-vector-icon="stroked"
      aria-hidden="true"
    >
      <Icon />
    </span>
  );
}

const headingIcons = {
  profile: ContactRound,
  experience: BriefcaseBusiness,
  skills: Brain,
  languages: Globe2,
  certificate: BadgeCheck,
  education: GraduationCap,
} satisfies Record<NonNullable<Extract<AtomRender, { type: "blockHeading" }>["icon"]>, LucideIcon>;

function HeadingIcon({ icon }: { icon: keyof typeof headingIcons }) {
  const Icon = headingIcons[icon];
  return <Icon aria-hidden="true" />;
}

function PairView({
  pair,
  theme,
  style,
}: {
  pair: PairItem;
  theme: Theme;
  style?: "text" | "meter" | "dots" | "list" | "stacked" | "colon" | "plain" | "pill";
}) {
  const pairStyle = style ?? theme.pairStyle;
  // Çubuk yalnızca seviye gerçekten çözümlenebiliyorsa çizilir; sertifika
  // gibi kayıtlarda `detail` kurum adıdır ve metin olarak kalması gerekir.
  const level = pairStyle === "meter" || pairStyle === "dots"
    ? proficiencyLevel(pair.detail)
    : null;
  return (
    <div className="cv-pair" data-style={pairStyle}>
      <span className="cv-pair-main">
        {pairStyle === "list" && <span className="cv-pair-bullet" aria-hidden="true">•</span>}
        <span className="cv-pair-name">{pair.name}</span>
        {pair.detail && level === null && (
          <span className="cv-pair-detail">
            {pairStyle === "stacked"
              ? pair.detail
              : pairStyle === "colon"
                ? `: ${pair.detail}`
                : ` — ${pair.detail}`}
          </span>
        )}
        {pair.url && (
          <span className="cv-entry-url">
            <a href={pair.url.startsWith("http") ? pair.url : `https://${pair.url}`}>{pair.url}</a>
          </span>
        )}
      </span>
      {level !== null && (
        <span className="cv-pair-meter" data-style={pairStyle}>
          {pairStyle === "meter" && <span className="cv-meter-label">{pair.detail}</span>}
          <span className="cv-meter" aria-hidden="true">
            {Array.from({ length: PROFICIENCY_STEPS }, (_, step) => (
              <span className="cv-meter-step" key={step} data-on={step < level || undefined} />
            ))}
          </span>
        </span>
      )}
      {pair.meta && <span className="cv-pair-meta">{pair.meta}</span>}
    </div>
  );
}

export function AtomView({ render, document }: { render: AtomRender; document: AtomViewDocument }) {
  const { theme, header } = document;

  switch (render.type) {
    case "header": {
      const text = (
        <div className="cv-header-text">
          <h1 className="cv-name" data-case={theme.nameCase}>
            {theme.nameCase === "upper"
              ? (header.fullName || document.title).toLocaleUpperCase(document.locale)
              : header.fullName || document.title}
          </h1>
          {header.showHeadline && header.headline && <p className="cv-headline">{header.headline}</p>}
          {!portraitInSideColumn(document) && <ContactLine header={header} theme={theme} />}
        </div>
      );
      // Yerleşim tanımlı olsa da görsel yüklenmemişse portre alanı çizilmez;
      // yan sütuna taşınmışsa da başlıkta ikinci kez çizilmemeli.
      const banded = Boolean(theme.headerBand);
      if (!hasPortrait(header.photo) || portraitInSideColumn(document)) {
        return (
          <header
            className="cv-header"
            data-align={header.align}
            data-banded={banded || undefined}
            data-headline-inline={header.headlineLayout === "inline" || undefined}
            data-header-colored={theme.headerColored || undefined}
          >
            {text}
          </header>
        );
      }
      return (
        <header
          className="cv-header cv-header-with-photo"
          data-align={header.align}
          // Yan sütuna taşınamayan portre (tek sütunlu düzen) başlıkta sola yaslanır.
          data-photo={header.photo.position === "side" ? "left" : header.photo.position}
          data-banded={banded || undefined}
          data-headline-inline={header.headlineLayout === "inline" || undefined}
          data-header-colored={theme.headerColored || undefined}
        >
          {/* Data URL olduğu için next/image devreye girmez; ayrıca PDF'e de bu
              elemandan okunan konum ve ölçüyle gömülür. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="cv-photo"
            data-shape={header.photo.shape}
            src={header.photo.dataUrl}
            alt=""
            style={photoStyle(header.photo)}
          />
          {text}
        </header>
      );
    }

    case "portrait": {
      if (!hasPortrait(header.photo)) return null;
      return (
        <div className="cv-portrait">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="cv-photo"
            data-shape={header.photo.shape}
            src={header.photo.dataUrl}
            alt=""
            style={photoStyle(header.photo)}
          />
        </div>
      );
    }

    case "contacts":
      return <ContactLine header={header} theme={theme} />;

    case "blockHeading":
      return (
        <h2
          className="cv-heading"
          data-style={theme.headingStyle}
          data-filled={theme.headingBackground || undefined}
          data-bar={theme.headingAccentBar || undefined}
        >
          {render.icon && (
            <span className="cv-heading-icon">
              <HeadingIcon icon={render.icon} />
            </span>
          )}
          {theme.headingStyle === "caps" ||
          theme.headingStyle === "caps-rule" ||
          theme.headingStyle === "caps-short-rule"
            ? render.title.toLocaleUpperCase(document.locale)
            : render.title}
        </h2>
      );

    case "paragraph":
      return <p className="cv-paragraph" data-splittable-text>{render.text}</p>;

    case "timelineHead": {
      const { item } = render;
      const dates = [item.startDate, item.endDate].filter(Boolean).join(" – ");
      const inline = theme.dateAlign === "inline";
      const dateLeft = theme.dateAlign === "left";
      const below = theme.dateAlign === "below";
      const entryOrder = render.entryOrder ?? theme.entryOrder;
      const titleOrganizationInline = entryOrder === "titleOrganizationInline";
      const organizationTitleInline = entryOrder === "organizationTitleInline";
      const organizationInline = titleOrganizationInline || organizationTitleInline;
      // Sol tarih rayı tarih ile konumu birlikte taşır; kayıt düzeyindeki eski
      // "sağda" tercihi burada uygulanırsa konum iki ayrı tarafta yinelenir.
      const locationRight = !dateLeft && !below && (
        theme.timelineLocationAlign === "right" ||
        (theme.timelineLocationAlign === "item" && item.locationAlign === "right")
      );
      const meta = [
        organizationInline ? "" : item.organization,
        locationRight || dateLeft || below ? "" : item.location,
      ]
        .filter(Boolean)
        .join(", ");
      return (
        <div
          className="cv-entry-head"
          data-inline={inline}
          data-date-left={dateLeft || undefined}
          data-location-right={locationRight || undefined}
          data-marker={theme.timelineMarker === "line" || undefined}
        >
          <div className="cv-entry-main" data-order={entryOrder}>
            {/* Kurum vurgulu yazılırken konumdan ayrılır: sayfaya ritmi veren
                şey, her kaydın başındaki renkli kurum adının tekrarıdır. */}
            {meta && theme.organizationColored ? (
              <span className="cv-entry-org" data-colored data-italic={theme.organizationItalic || undefined}>
                <span className="cv-entry-company">{item.organization}</span>
                {item.organization && item.location && !locationRight && <span className="cv-entry-place">, {item.location}</span>}
                {!item.organization && item.location && !locationRight && <span className="cv-entry-place">{item.location}</span>}
              </span>
            ) : (
              meta && <span className="cv-entry-org" data-italic={theme.organizationItalic || undefined}>{meta}</span>
            )}
            <span className="cv-entry-titleline">
              {organizationTitleInline && item.organization && (
                <span className="cv-entry-inline-company">{item.organization}</span>
              )}
              {organizationTitleInline && item.organization && item.title && <span>, </span>}
              <span className="cv-entry-title" data-inline-secondary={organizationTitleInline || undefined}>
                {item.title}
              </span>
              {titleOrganizationInline && item.organization && (
                <span className="cv-entry-inline-org">, {item.organization}</span>
              )}
              {inline && dates && <span className="cv-entry-dates-inline"> · {dates}</span>}
            </span>
            {below && (dates || item.location) && (
              <span className="cv-entry-below-meta">
                {dates}
                {dates && item.location && <span> | </span>}
                {item.location}
              </span>
            )}
            {item.url && (
              <span className="cv-entry-url">
                <a href={item.url.startsWith("http") ? item.url : `https://${item.url}`}>{item.url}</a>
              </span>
            )}
          </div>
          {!below && (dateLeft || locationRight || (!inline && dates)) && (
            <span className="cv-entry-side">
              {dateLeft && dates && <span className="cv-entry-dates">{dates}</span>}
              {dateLeft && item.location && <span className="cv-entry-place">{item.location}</span>}
              {!dateLeft && !inline && dates && <span className="cv-entry-dates">{dates}</span>}
              {locationRight && item.location && <span className="cv-entry-place">{item.location}</span>}
            </span>
          )}
        </div>
      );
    }

    case "timelineBullet":
    case "bullet":
      return (
        <div
          className="cv-bullet"
          data-continuation={render.continuation || undefined}
          data-date-left={(render.type === "timelineBullet" && theme.dateAlign === "left") || undefined}
          data-marker={
            render.type === "timelineBullet" && theme.timelineMarker === "line" ? true : undefined
          }
        >
          <span className="cv-bullet-mark" aria-hidden="true">
            {theme.bulletChar}
          </span>
          <span className="cv-bullet-text" data-splittable-text>{render.text}</span>
        </div>
      );

    case "achievementRow":
      return (
        <div
          className="cv-achievements"
          style={{ gridTemplateColumns: `repeat(${render.columns}, minmax(0, 1fr))` }}
        >
          {render.items.map((item) => (
            <div className="cv-achievement" key={item.id}>
              {item.title && (
                <span className="cv-achievement-title">
                  <AchievementIcon id={item.icon} />
                  {item.title}
                </span>
              )}
              {item.text && <span className="cv-achievement-text">{item.text}</span>}
            </div>
          ))}
        </div>
      );

    case "tagGroup": {
      const { group } = render;
      const tagStyle = render.style ?? theme.tagStyle;
      if (tagStyle !== "inline") {
        return (
          <div className="cv-tags" data-style={tagStyle}>
            {group.label && <span className="cv-tags-label">{group.label}</span>}
            <span
              className="cv-tag-list"
              style={tagStyle === "grid" && render.columns
                ? { gridTemplateColumns: `repeat(${render.columns}, minmax(0, 1fr))` }
                : undefined}
            >
              {group.tags.map((tag, index) => (
                <span className="cv-tag" key={index}>
                  {(tagStyle === "grid" || tagStyle === "list") && (
                    <span className="cv-tag-bullet" aria-hidden="true">•</span>
                  )}
                  {tag}
                </span>
              ))}
            </span>
          </div>
        );
      }
      return (
        <p className="cv-tags">
          {group.label && <span className="cv-tags-label">{group.label}: </span>}
          {group.tags.join(", ")}
        </p>
      );
    }

    case "pair": {
      return <PairView pair={render.pair} theme={theme} style={render.style} />;
    }

    case "pairRow":
      return (
        <div
          className="cv-pair-row"
          style={{ gridTemplateColumns: `repeat(${render.columns}, minmax(0, 1fr))` }}
        >
          {render.items.map((pair) => (
            <PairView pair={pair} theme={theme} style={render.style} key={pair.id} />
          ))}
        </div>
      );
  }
}
