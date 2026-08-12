"use client";

import { useId, useMemo, useState, type HTMLAttributes, type ReactNode } from "react";
import { isKnownSkill, resolveSkillName, searchSkillSuggestions } from "@/lib/skills";
import { normalizeText } from "@/lib/text";
import type { Locale } from "@/types/resume";

/**
 * Yazdıkça sözlük önerileri gösteren yetkinlik girişi. Enter ilk öneriyi ekler;
 * eşleşme yoksa kullanıcının kendi ifadesini korur. Böylece virgül ayracı gibi
 * görünmeyen bir kurala ihtiyaç kalmaz.
 */
export function TagsField({
  label,
  tags,
  onCommit,
  placeholder,
  hint,
  locale = "tr",
}: {
  label: string;
  tags: string[];
  onCommit: (tags: string[]) => void;
  placeholder?: string;
  hint?: string;
  locale?: Locale;
}) {
  const inputId = useId();
  const [draft, setDraft] = useState("");
  const suggestions = useMemo(
    () => searchSkillSuggestions(draft, tags, 6, locale),
    [draft, locale, tags],
  );
  const knownTags = tags.filter(isKnownSkill);
  const customTags = tags.filter((tag) => !isKnownSkill(tag));

  function addTag(value: string) {
    const next = resolveSkillName(value, locale);
    if (!next) return;
    const normalized = normalizeText(next);
    if (!tags.some((tag) => normalizeText(tag) === normalized)) onCommit([...tags, next]);
    setDraft("");
  }

  function removeTag(value: string) {
    const normalized = normalizeText(value);
    onCommit(tags.filter((tag) => normalizeText(tag) !== normalized));
  }

  const tagList = (items: string[]) => (
    <div className="skill-tag-list">
      {items.map((tag) => (
        <span className="skill-tag" key={tag}>
          {tag}
          <button type="button" aria-label={`${tag} yetkinliğini kaldır`} onClick={() => removeTag(tag)}>×</button>
        </span>
      ))}
    </div>
  );

  return (
    <div className="field skill-entry-field">
      <label htmlFor={inputId}>{label}</label>
      <input
        id={inputId}
        type="text"
        value={draft}
        placeholder={placeholder}
        autoComplete="off"
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          addTag(suggestions[0] ?? draft);
        }}
      />
      {draft.trim() && (
        <div className="skill-suggestion-list" aria-label={`${label} önerileri`}>
          {suggestions.length ? suggestions.map((suggestion) => (
            <button
              type="button"
              key={suggestion}
              aria-label={`${suggestion} önerisini ekle`}
              onClick={() => addTag(suggestion)}
            >
              <span>{suggestion}</span>
              <small>Enter ile ekle</small>
            </button>
          )) : (
            <button type="button" className="skill-custom-option" onClick={() => addTag(draft)}>
              <span>“{draft.trim()}” terimini ekle</span>
              <small>Önerilerde yok; Enter ile yine ekleyebilirsin.</small>
            </button>
          )}
        </div>
      )}
      {hint && <small className="field-hint">{hint}</small>}
      {knownTags.length > 0 && (
        <div className="skill-selected-tags">
          <small>Eklediklerin</small>
          {tagList(knownTags)}
        </div>
      )}
      {customTags.length > 0 && (
        <div className="skill-selected-tags custom">
          <small>Öneriler dışında eklediklerin</small>
          {tagList(customTags)}
        </div>
      )}
    </div>
  );
}

export function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  hint,
  maxLength,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  hint?: string;
  maxLength?: number;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        onChange={(event) =>
          onChange(maxLength === undefined ? event.target.value : event.target.value.slice(0, maxLength))
        }
      />
      {hint && <small className="field-hint">{hint}</small>}
    </label>
  );
}

export function TextArea({
  label,
  value,
  onChange,
  rows = 4,
  placeholder,
  hint,
  maxLength,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  placeholder?: string;
  hint?: string;
  maxLength?: number;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <textarea
        rows={rows}
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        onChange={(event) =>
          onChange(maxLength === undefined ? event.target.value : event.target.value.slice(0, maxLength))
        }
      />
      {hint && <small className="field-hint">{hint}</small>}
    </label>
  );
}

/**
 * Ay adları CV diline göre yazılır: sihirbaz arayüzü Türkçe olsa da tarih metni
 * belgeye gömülür ve İngilizce bir CV'de "Haz 2024" yanlış olurdu. Kısaltmalar
 * örnek verinin biçimiyle birebir aynı ("Haz 2024", "Feb 2023") ki eski kayıtlar
 * seçicilere sorunsuz geri okunsun.
 */
const MONTHS: Record<Locale, string[]> = {
  tr: ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
};

/** Serbest tarih metnini ay ve yıla çözer; iki dilin kısaltmalarını da tanır. */
function parseMonthYear(value: string, locale: Locale) {
  let year = "";
  let month = -1;
  for (const token of value.trim().split(/\s+/)) {
    if (/^\d{4}$/.test(token)) {
      year = token;
      continue;
    }
    const lower = token.toLocaleLowerCase(locale);
    for (const lang of [locale, locale === "tr" ? "en" : "tr"] as const) {
      const found = MONTHS[lang].findIndex((name) => name.toLocaleLowerCase(lang) === lower);
      if (found >= 0) {
        month = found;
        break;
      }
    }
  }
  return { month, year };
}

/** Ay ve yılı belgeye yazılan metne dönüştürür; biri eksikse var olanı korur. */
function formatMonthYear(month: number, year: string, locale: Locale) {
  if (year && month >= 0) return `${MONTHS[locale][month]} ${year}`;
  if (month >= 0) return MONTHS[locale][month];
  return year;
}

/**
 * Tarih girişi: serbest metin yerine ay + yıl açılır listesi. Değer yine serbest
 * metin olarak saklanır (zaman çizelgesi tarihleri her yerde string), böylece
 * "Devam" gibi özel değerler ve eski kayıtlar bozulmaz.
 */
export function MonthYearField({
  label,
  value,
  onChange,
  locale,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  locale: Locale;
  hint?: string;
}) {
  const { month, year } = parseMonthYear(value, locale);
  const current = new Date().getFullYear();
  const years = Array.from({ length: 56 }, (_, index) => String(current + 1 - index));
  const monthLabel = locale === "tr" ? "Ay" : "Month";
  const yearLabel = locale === "tr" ? "Yıl" : "Year";
  return (
    <div className="field month-year-field">
      <span>{label}</span>
      <div className="month-year-inputs">
        <select
          aria-label={`${label} · ${monthLabel}`}
          value={month}
          onChange={(event) => onChange(formatMonthYear(Number(event.target.value), year, locale))}
        >
          <option value={-1}>{monthLabel}</option>
          {MONTHS[locale].map((name, index) => (
            <option key={name} value={index}>
              {name}
            </option>
          ))}
        </select>
        <select
          aria-label={`${label} · ${yearLabel}`}
          value={year}
          onChange={(event) => onChange(formatMonthYear(month, event.target.value, locale))}
        >
          <option value="">{yearLabel}</option>
          {years.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>
      {hint && <small className="field-hint">{hint}</small>}
    </div>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  format,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  format?: (value: number) => string;
}) {
  return (
    <label className="field slider-field">
      <span>
        {label}
        <em>{format ? format(value) : value}</em>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}

export function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
}) {
  return (
    <div className="field">
      <span>{label}</span>
      <div className="choice-row" role="group" aria-label={label}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            className={option.value === value ? "choice active" : "choice"}
            aria-pressed={option.value === value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="switch-label">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      {label}
    </label>
  );
}

/** Sürüklenebilir kart başlığı: taşıma tutamacı, klavye düğmeleri ve eylemler. */
export function SortableCardHeader({
  title,
  locale = "tr",
  dragHandleProps,
  onMoveUp,
  onMoveDown,
  onRemove,
  extra,
}: {
  title: ReactNode;
  locale?: Locale;
  dragHandleProps?: HTMLAttributes<HTMLSpanElement>;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove: () => void;
  extra?: ReactNode;
}) {
  return (
    <div className="sortable-head">
      <span className="drag-handle" aria-hidden="true" {...dragHandleProps}>
        ⠿
      </span>
      <div className="sortable-title">{title}</div>
      {extra}
      <div className="sortable-actions">
        <button type="button" aria-label={locale === "tr" ? "Yukarı taşı" : "Move up"} onClick={onMoveUp}>
          ↑
        </button>
        <button type="button" aria-label={locale === "tr" ? "Aşağı taşı" : "Move down"} onClick={onMoveDown}>
          ↓
        </button>
        <button type="button" aria-label={locale === "tr" ? "Sil" : "Delete"} className="danger-text" onClick={onRemove}>
          ✕
        </button>
      </div>
    </div>
  );
}
