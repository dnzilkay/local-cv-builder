"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { SAFE_TEXT_MAX_LENGTH, SHORT_TEXT_MAX_LENGTH } from "@/lib/limits";
import type { Locale, ResumeDocument } from "@/types/resume";

export type VariantDetails = {
  title: string;
  targetRole: string;
  jobDescription: string;
};

export function VariantDialog({
  source,
  locale,
  onClose,
  onCreate,
}: {
  source: ResumeDocument;
  locale: Locale;
  onClose: () => void;
  onCreate: (details: VariantDetails) => Promise<void>;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const text = variantText[locale];
  const [details, setDetails] = useState<VariantDetails>(() => ({
    title: `${source.title} — ${variantText[source.locale].variantSuffix}`,
    targetRole: source.targetRole,
    jobDescription: "",
  }));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!details.title.trim() || pending) return;
    setPending(true);
    setError("");
    try {
      await onCreate(details);
    } catch {
      setError(text.createFailed);
      setPending(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="variant-dialog"
      aria-labelledby="variant-dialog-title"
      aria-describedby="variant-dialog-description"
      onCancel={(event) => {
        if (pending) event.preventDefault();
        else onClose();
      }}
    >
      <form className="variant-dialog-form" onSubmit={(event) => void submit(event)}>
        <div className="variant-dialog-heading">
          <div>
            <span>{text.eyebrow}</span>
            <h2 id="variant-dialog-title">{text.title}</h2>
            <p id="variant-dialog-description">{text.description}</p>
          </div>
          <button type="button" className="icon-button" aria-label={text.close} onClick={onClose} disabled={pending}>
            ×
          </button>
        </div>

        <label className="field">
          <span>{text.documentName}</span>
          <input
            autoFocus
            required
            maxLength={160}
            value={details.title}
            onChange={(event) => setDetails((current) => ({ ...current, title: event.target.value }))}
          />
        </label>
        <label className="field">
          <span>{text.targetRole}</span>
          <input
            maxLength={SHORT_TEXT_MAX_LENGTH}
            placeholder={text.targetRolePlaceholder}
            value={details.targetRole}
            onChange={(event) => setDetails((current) => ({ ...current, targetRole: event.target.value }))}
          />
        </label>
        <label className="field">
          <span>{text.jobPosting}</span>
          <textarea
            rows={8}
            maxLength={SAFE_TEXT_MAX_LENGTH}
            placeholder={text.jobPostingPlaceholder}
            value={details.jobDescription}
            onChange={(event) => setDetails((current) => ({ ...current, jobDescription: event.target.value }))}
          />
          <small className="field-hint">
            {details.jobDescription.length} / {SAFE_TEXT_MAX_LENGTH} {text.characters}
          </small>
        </label>

        <p className="variant-dialog-note">{text.note}</p>
        {error && <p className="variant-dialog-error" role="alert">{error}</p>}

        <div className="variant-dialog-actions">
          <button type="button" className="secondary-button" onClick={onClose} disabled={pending}>
            {text.cancel}
          </button>
          <button type="submit" className="primary-button" disabled={!details.title.trim() || pending}>
            {pending ? text.creating : text.create}
          </button>
        </div>
      </form>
    </dialog>
  );
}

const variantText = {
  tr: {
    eyebrow: "İlana özel çalışma alanı", title: "CV varyantı oluştur", description: "Mevcut CV korunur; yeni kopya bu ilana özel ve bağımsız olur.", close: "Pencereyi kapat", variantSuffix: "Varyant", documentName: "Yeni CV adı", targetRole: "Hedef pozisyon", targetRolePlaceholder: "Örn. Backend Engineer", jobPosting: "Hedef iş ilanı", jobPostingPlaceholder: "İlan metnini buraya yapıştır…", characters: "karakter", note: "Kopyada bölüm görünürlüğünü ve içeriği değiştirebilir, ATS panelinde ilan eşleşmesini izleyebilirsin.", cancel: "Vazgeç", create: "Varyantı oluştur", creating: "Oluşturuluyor…", createFailed: "Varyant oluşturulamadı. Lütfen tekrar dene.",
  },
  en: {
    eyebrow: "Job-specific workspace", title: "Create a resume variant", description: "Your current resume stays intact; the new copy is independent and tailored to this posting.", close: "Close dialog", variantSuffix: "Variant", documentName: "New resume name", targetRole: "Target role", targetRolePlaceholder: "e.g. Backend Engineer", jobPosting: "Target job posting", jobPostingPlaceholder: "Paste the job posting here…", characters: "characters", note: "You can change section visibility and content in the copy, then track the posting match in the ATS panel.", cancel: "Cancel", create: "Create variant", creating: "Creating…", createFailed: "The variant could not be created. Please try again.",
  },
} satisfies Record<Locale, Record<string, string>>;
