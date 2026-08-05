"use client";

import type { CSSProperties } from "react";
import { Code, Globe2, Link, Mail, MapPin, Phone, type LucideIcon } from "lucide-react";
import { contactIconKind, resolveContactHref, type ContactIconKind } from "@/lib/contact";
import { fontStack } from "@/lib/fonts";
import { mmToPt } from "@/lib/layout/units";
import { AchievementIcon } from "@/components/icons/AchievementIcon";
import { portraitInSideColumn, type AtomRender } from "@/lib/layout/atoms";
import { hasPortrait, type HeaderSettings, type ResumeDocument, type Theme } from "@/types/resume";
import { PROFICIENCY_STEPS, proficiencyLevel } from "@/lib/proficiency";

/** Atom çizimi; bloklar, sayfa ayarları ve ATS metni gibi belge alanlarına ihtiyaç duymaz. */
export type AtomViewDocument = Pick<ResumeDocument, "title" | "locale" | "header" | "theme" | "page">;

/**
 * Tema değerlerini CSS değişkenlerine çevirir. Ölçüm katmanı ile sayfa katmanı aynı
 * değişkenleri kullandığı için ikisinin ölçüleri birebir örtüşür.
 */
export function themeVariables(document: ResumeDocument): CSSProperties {
  const { theme, header } = document;
  return {
    "--cv-font": fontStack(theme.fontId),
    "--cv-size": `${theme.baseFontSize}pt`,
    "--cv-lh": `${theme.lineHeight}`,
    "--cv-accent": theme.accent,
    "--cv-text": theme.textColor,
    "--cv-muted": theme.mutedColor,
    "--cv-heading-size": `${theme.baseFontSize * theme.headingScale}pt`,
    "--cv-name-size": `${theme.baseFontSize + header.nameSizeDelta}pt`,
    "--cv-heading-color": theme.headingColored ? theme.accent : theme.textColor,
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
  } as CSSProperties;
}

function ContactLine({ header, theme }: { header: HeaderSettings; theme: Theme }) {
  const fields = header.fields.filter((field) => field.visible && field.value.trim());
  if (fields.length === 0) return null;
  const stacked = theme.contactLayout === "stacked";
  return (
    <p className="cv-contact" data-layout={theme.contactLayout}>
      {fields.map((field, index) => {
        const href = resolveContactHref(field);
        return (
          <span key={field.id} className="cv-contact-item">
            {/* Yığın düzende ayraç yerine satır sonu kullanılır. */}
            {index > 0 && !stacked && <span className="cv-sep"> {header.separator} </span>}
            {header.showContactIcons && <ContactIcon kind={contactIconKind(field)} />}
            {/*
             * Bağlantı rengi CSS'ten gelir, satır içi stilden değil: renkli bandın
             * içinde vurgu rengi zeminle aynı tona düşüp iletişim bilgilerini
             * görünmez kılıyordu ve satır içi stil hiçbir kuralla düzeltilemiyordu.
             */}
            {href ? <a href={href}>{field.value}</a> : field.value}
          </span>
        );
      })}
    </p>
  );
}

const contactIcons: Record<ContactIconKind, LucideIcon> = {
  email: Mail,
  phone: Phone,
  location: MapPin,
  linkedin: Link,
  github: Code,
  web: Globe2,
};

function ContactIcon({ kind }: { kind: ContactIconKind }) {
  const Icon = contactIcons[kind];
  return (
    <span className="cv-contact-icon" data-contact-icon={kind} aria-hidden="true">
      <Icon />
    </span>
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
          <ContactLine header={header} theme={theme} />
        </div>
      );
      // Yerleşim tanımlı olsa da görsel yüklenmemişse portre alanı çizilmez;
      // yan sütuna taşınmışsa da başlıkta ikinci kez çizilmemeli.
      const banded = Boolean(theme.headerBand);
      if (!hasPortrait(header.photo) || portraitInSideColumn(document)) {
        return (
          <header className="cv-header" data-align={header.align} data-banded={banded || undefined}>
            {text}
          </header>
        );
      }
      const side = `${mmToPt(header.photo.size)}pt`;
      return (
        <header
          className="cv-header cv-header-with-photo"
          data-align={header.align}
          // Yan sütuna taşınamayan portre (tek sütunlu düzen) başlıkta sola yaslanır.
          data-photo={header.photo.position === "side" ? "left" : header.photo.position}
          data-banded={banded || undefined}
        >
          {/* Data URL olduğu için next/image devreye girmez; ayrıca PDF'e de bu
              elemandan okunan konum ve ölçüyle gömülür. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="cv-photo"
            data-shape={header.photo.shape}
            src={header.photo.dataUrl}
            alt=""
            style={{ width: side, height: side }}
          />
          {text}
        </header>
      );
    }

    case "portrait": {
      if (!hasPortrait(header.photo)) return null;
      const size = `${mmToPt(header.photo.size)}pt`;
      return (
        <div className="cv-portrait">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="cv-photo"
            data-shape={header.photo.shape}
            src={header.photo.dataUrl}
            alt=""
            style={{ width: size, height: size }}
          />
        </div>
      );
    }

    case "blockHeading":
      return (
        <h2
          className="cv-heading"
          data-style={theme.headingStyle}
          data-filled={theme.headingBackground || undefined}
          data-bar={theme.headingAccentBar || undefined}
        >
          {theme.headingStyle === "caps" ? render.title.toLocaleUpperCase(document.locale) : render.title}
        </h2>
      );

    case "paragraph":
      return <p className="cv-paragraph" data-splittable-text>{render.text}</p>;

    case "timelineHead": {
      const { item } = render;
      const dates = [item.startDate, item.endDate].filter(Boolean).join(" – ");
      const inline = theme.dateAlign === "inline";
      const meta = [item.organization, item.location].filter(Boolean).join(", ");
      return (
        <div
          className="cv-entry-head"
          data-inline={inline}
          data-marker={theme.timelineMarker === "line" || undefined}
        >
          <div className="cv-entry-main" data-order={theme.entryOrder}>
            {/* Kurum vurgulu yazılırken konumdan ayrılır: sayfaya ritmi veren
                şey, her kaydın başındaki renkli kurum adının tekrarıdır. */}
            {meta && theme.organizationColored ? (
              <span className="cv-entry-org" data-colored>
                <span className="cv-entry-company">{item.organization}</span>
                {item.organization && item.location && <span className="cv-entry-place">, {item.location}</span>}
                {!item.organization && item.location && <span className="cv-entry-place">{item.location}</span>}
              </span>
            ) : (
              meta && <span className="cv-entry-org">{meta}</span>
            )}
            <span className="cv-entry-titleline">
              <span className="cv-entry-title">{item.title}</span>
              {inline && dates && <span className="cv-entry-dates-inline"> · {dates}</span>}
            </span>
            {item.url && (
              <span className="cv-entry-url">
                <a href={item.url.startsWith("http") ? item.url : `https://${item.url}`}>{item.url}</a>
              </span>
            )}
          </div>
          {!inline && dates && <span className="cv-entry-dates">{dates}</span>}
        </div>
      );
    }

    case "timelineBullet":
    case "bullet":
      return (
        <div
          className="cv-bullet"
          data-continuation={render.continuation || undefined}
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
      if (theme.tagStyle === "pill" || theme.tagStyle === "outline") {
        return (
          <div className="cv-tags" data-style={theme.tagStyle}>
            {group.label && <span className="cv-tags-label">{group.label}</span>}
            <span className="cv-tag-list">
              {group.tags.map((tag, index) => (
                <span className="cv-tag" key={index}>{tag}</span>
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
      const { pair } = render;
      // Çubuk yalnızca seviye gerçekten çözümlenebiliyorsa çizilir; sertifika
      // gibi kayıtlarda `detail` kurum adıdır ve metin olarak kalması gerekir.
      const level = theme.pairStyle === "meter" ? proficiencyLevel(pair.detail) : null;
      return (
        <div className="cv-pair">
          <span className="cv-pair-main">
            <span className="cv-pair-name">{pair.name}</span>
            {pair.detail && level === null && <span className="cv-pair-detail"> — {pair.detail}</span>}
            {pair.url && (
              <span className="cv-entry-url">
                <a href={pair.url.startsWith("http") ? pair.url : `https://${pair.url}`}>{pair.url}</a>
              </span>
            )}
          </span>
          {level !== null && (
            <span className="cv-pair-meter">
              <span className="cv-meter-label">{pair.detail}</span>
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
  }
}
