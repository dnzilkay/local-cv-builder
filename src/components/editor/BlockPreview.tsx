"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import type { BlockContent, Locale, TimelineItem } from "@/types/resume";

/**
 * Bir bloğun salt-okunur özeti. Accordion açıldığında forma girmeden önce
 * "bu bölümde ne var" sorusunu yanıtlar. Çok öğeli tiplerde (deneyim/timeline)
 * her öğe kendi içinde açılıp kapanır; uzun madde listeleri kapalı gelir.
 */
export function BlockPreview({ content, locale }: { content: BlockContent; locale: Locale }) {
  const t = previewText[locale];
  switch (content.kind) {
    case "text":
      return content.text.trim() ? (
        <p className="block-preview-text">{content.text.trim()}</p>
      ) : (
        <p className="block-preview-empty">{t.empty}</p>
      );
    case "timeline":
      return <TimelinePreview items={content.items} locale={locale} />;
    case "tags":
      return content.groups.length ? (
        <ul className="block-preview-list">
          {content.groups.map((group) => (
            <li key={group.id}>
              <strong>{group.label || t.untitled}</strong>
              {group.tags.length > 0 && <span>{group.tags.join(" · ")}</span>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="block-preview-empty">{t.empty}</p>
      );
    case "pairs":
      return content.pairs.length ? (
        <ul className="block-preview-list">
          {content.pairs.map((pair) => (
            <li key={pair.id}>
              <strong>{pair.name || t.untitled}</strong>
              {[pair.detail, pair.meta].filter(Boolean).length > 0 && (
                <span>{[pair.detail, pair.meta].filter(Boolean).join(" · ")}</span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="block-preview-empty">{t.empty}</p>
      );
    case "bullets": {
      const filled = content.bullets.filter((bullet) => bullet.text.trim());
      return filled.length ? (
        <ul className="block-preview-bullets">
          {filled.map((bullet) => (
            <li key={bullet.id}>{bullet.text}</li>
          ))}
        </ul>
      ) : (
        <p className="block-preview-empty">{t.empty}</p>
      );
    }
    case "achievements":
      return content.items.some((item) => item.title.trim() || item.text.trim()) ? (
        <ul className="block-preview-list">
          {content.items.map((item) => (
            <li key={item.id}>
              <strong>{item.title.trim() || t.untitled}</strong>
              {item.text.trim() && <span>{item.text.trim()}</span>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="block-preview-empty">{t.empty}</p>
      );
  }
}

function TimelinePreview({ items, locale }: { items: TimelineItem[]; locale: Locale }) {
  const t = previewText[locale];
  const [openId, setOpenId] = useState<string | null>(null);

  if (items.length === 0) return <p className="block-preview-empty">{t.empty}</p>;

  return (
    <ul className="entry-preview-list">
      {items.map((item) => {
        const open = openId === item.id;
        const bullets = item.highlights.filter((line) => line.trim());
        const meta = [item.organization, dateRange(item, t)].filter(Boolean).join(" · ");
        const expandable = bullets.length > 0 || Boolean(item.description.trim());
        return (
          <li key={item.id} className="entry-preview" data-open={open || undefined}>
            <button
              type="button"
              className="entry-preview-head"
              aria-expanded={expandable ? open : undefined}
              disabled={!expandable}
              onClick={() => setOpenId(open ? null : item.id)}
            >
              {expandable && <ChevronRight className="entry-caret" size={13} aria-hidden="true" />}
              <span className="entry-preview-title">
                <strong>{item.title.trim() || t.untitledEntry}</strong>
                {meta && <small>{meta}</small>}
              </span>
            </button>
            {open && expandable && (
              <div className="entry-preview-body">
                {item.description.trim() && <p>{item.description.trim()}</p>}
                {bullets.length > 0 && (
                  <ul>
                    {bullets.map((line, index) => (
                      <li key={index}>{line}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function dateRange(item: TimelineItem, t: (typeof previewText)[Locale]) {
  const start = item.startDate.trim();
  const end = item.endDate.trim();
  if (!start && !end) return "";
  return `${start || "?"} – ${end || t.present}`;
}

const previewText: Record<Locale, { empty: string; untitled: string; untitledEntry: string; present: string }> = {
  tr: { empty: "Henüz içerik yok.", untitled: "Adsız", untitledEntry: "Adsız kayıt", present: "Devam" },
  en: { empty: "No content yet.", untitled: "Untitled", untitledEntry: "Untitled entry", present: "Present" },
};
