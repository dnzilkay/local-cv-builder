"use client";

import type { HTMLAttributes, ReactNode } from "react";
import type { Locale } from "@/types/resume";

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
