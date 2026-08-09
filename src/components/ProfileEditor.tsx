"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { BlockContentEditor } from "@/components/editor/BlockContentEditor";
import { Choice, Field, SortableCardHeader } from "@/components/editor/fields";
import { blockKindHints, blockKindLabels, createBlock, uid } from "@/lib/blocks";
import { getLocalePreference } from "@/lib/preferences";
import { createProfileRepository } from "@/lib/profile-repository";
import { useResumeDocument } from "@/lib/use-resume-document";
import type { BlockKind, ContactField, Locale } from "@/types/resume";

/**
 * Profil düzenleme, CV editörünün sadeleştirilmiş bir kardeşidir: aynı içerik
 * havuzunu (kişisel bilgiler + bölümler) düzenler ama tema, sayfa düzeni, önizleme
 * ve PDF gibi belgeye özgü hiçbir şeyi göstermez. Böylece profil "yeniden
 * kullanılabilir içerik" kimliğini korur; kullanıcı burada bir CV değil, verisini
 * düzenler. Depoda içerik yine tam bir belge olarak durduğundan bölüm editörleri
 * (`BlockContentEditor`) olduğu gibi yeniden kullanılır.
 */
export function ProfileEditor({ id }: { id: string }) {
  const repository = useMemo(() => createProfileRepository(), []);
  const {
    document,
    saveState,
    update,
    updateBlock,
    moveBlock,
    addBlock,
    removeBlock,
    flush,
    undo,
    redo,
    canUndo,
    canRedo,
  } = useResumeDocument(id, repository);

  const [preferredLocale, setPreferredLocale] = useState<Locale>("tr");
  const [name, setName] = useState("");
  const [newKind, setNewKind] = useState<BlockKind>("text");
  const nameReady = useRef(false);

  useEffect(() => {
    queueMicrotask(() => setPreferredLocale(getLocalePreference()));
  }, []);

  // Profil adı belgeden ayrı bir alandır; belge yüklendiğinde depodan bir kez okunur.
  useEffect(() => {
    if (document && !nameReady.current) {
      nameReady.current = true;
      setName(repository.currentName());
    }
  }, [document, repository]);

  if (!document) {
    const t = uiText[preferredLocale];
    return (
      <main className="loading-screen">
        <p>{saveState === "missing" ? t.missing : t.loading}</p>
        <Link href="/resumes">{t.back}</Link>
      </main>
    );
  }

  const locale = document.locale;
  const t = uiText[locale];
  const { header } = document;

  async function commitName() {
    const trimmed = name.trim();
    if (!trimmed) {
      setName(repository.currentName());
      return;
    }
    if (trimmed === repository.currentName()) return;
    // Önce bekleyen belge değişikliklerini yaz; böylece yeniden adlandırma güncel
    // içeriğin üstüne değil, en son kaydedilmiş belgenin üstüne isim yazar.
    await flush();
    await repository.rename(trimmed);
    setName(repository.currentName());
  }

  const patchField = (fieldId: string, changes: Partial<ContactField>) =>
    update((current) => ({
      ...current,
      header: {
        ...current.header,
        fields: current.header.fields.map((field) =>
          field.id === fieldId ? { ...field, ...changes } : field,
        ),
      },
    }));

  const moveField = (from: number, to: number) =>
    update((current) => {
      if (to < 0 || to >= current.header.fields.length) return current;
      const fields = [...current.header.fields];
      const [moved] = fields.splice(from, 1);
      fields.splice(to, 0, moved);
      return { ...current, header: { ...current.header, fields } };
    });

  const addField = () =>
    update((current) => ({
      ...current,
      header: {
        ...current.header,
        fields: [
          ...current.header.fields,
          { id: uid(), label: "", value: "", href: "", linkMode: "auto", visible: true },
        ],
      },
    }));

  const removeField = (fieldId: string) =>
    update((current) => ({
      ...current,
      header: {
        ...current.header,
        fields: current.header.fields.filter((field) => field.id !== fieldId),
      },
    }));

  const addSection = () => addBlock(createBlock(newKind, blockKindLabels[locale][newKind]));

  return (
    <main className="profile-editor">
      <header className="profile-bar">
        <Link href="/resumes" className="profile-bar-back">
          ← {t.allProfiles}
        </Link>
        <label className="profile-name-field" aria-label={t.profileName}>
          <span>{t.profileName}</span>
          <input
            type="text"
            value={name}
            maxLength={120}
            placeholder={t.profileNamePlaceholder}
            onChange={(event) => setName(event.target.value)}
            onBlur={() => void commitName()}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur();
            }}
          />
        </label>
        <div className="profile-bar-actions">
          <span className="save-state" data-state={saveState}>
            {saveText(saveState, t)}
          </span>
          <button type="button" onClick={undo} disabled={!canUndo} aria-label={t.undo} title={t.undo}>
            ↶
          </button>
          <button type="button" onClick={redo} disabled={!canRedo} aria-label={t.redo} title={t.redo}>
            ↷
          </button>
        </div>
      </header>

      <div className="profile-editor-body panel-stack">
        <section className="editor-card">
          <div className="subsection-heading">
            <div>
              <h2>{t.personalDetails}</h2>
              <small>{t.personalHint}</small>
            </div>
          </div>
          <div className="two-col">
            <Field
              label={t.fullName}
              value={header.fullName}
              maxLength={120}
              onChange={(fullName) => update((current) => ({ ...current, header: { ...current.header, fullName } }))}
            />
            <Field
              label={t.headline}
              value={header.headline}
              maxLength={160}
              placeholder={t.headlinePlaceholder}
              onChange={(headline) => update((current) => ({ ...current, header: { ...current.header, headline } }))}
            />
          </div>

          <div className="subsection-heading">
            <div>
              <h3>{t.contact}</h3>
              <small>{t.contactHint}</small>
            </div>
            <button type="button" className="secondary-button" onClick={addField}>
              + {t.addContact}
            </button>
          </div>

          {header.fields.length === 0 ? (
            <p className="section-hint">{t.noContact}</p>
          ) : (
            <div className="contact-list">
              {header.fields.map((field, index) => (
                <article className="contact-card" key={field.id}>
                  <SortableCardHeader
                    title={field.label || t.untitledField}
                    locale={locale}
                    onMoveUp={() => moveField(index, index - 1)}
                    onMoveDown={() => moveField(index, index + 1)}
                    onRemove={() => removeField(field.id)}
                  />
                  <div className="contact-editor">
                    <div className="two-col">
                      <Field
                        label={t.fieldName}
                        value={field.label}
                        maxLength={60}
                        placeholder={t.fieldNamePlaceholder}
                        onChange={(label) => patchField(field.id, { label })}
                      />
                      <Field
                        label={t.value}
                        value={field.value}
                        maxLength={200}
                        placeholder={t.valuePlaceholder}
                        onChange={(value) => patchField(field.id, { value })}
                      />
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="editor-card">
          <div className="subsection-heading">
            <div>
              <h2>{t.sections}</h2>
              <small>{t.sectionsHint}</small>
            </div>
          </div>

          {document.blocks.length === 0 ? (
            <p className="section-hint">{t.noSections}</p>
          ) : (
            <div className="profile-section-list">
              {document.blocks.map((block, index) => (
                <article className="editor-card profile-section" key={block.id}>
                  <SortableCardHeader
                    title={
                      <span className="profile-section-kind">
                        {block.title || t.untitledSection}
                        <em>{blockKindLabels[locale][block.content.kind]}</em>
                      </span>
                    }
                    locale={locale}
                    onMoveUp={() => moveBlock(index, index - 1)}
                    onMoveDown={() => moveBlock(index, index + 1)}
                    onRemove={() => removeBlock(block.id)}
                  />
                  <Field
                    label={t.sectionTitle}
                    value={block.title}
                    maxLength={80}
                    placeholder={t.sectionTitlePlaceholder}
                    onChange={(title) => updateBlock(block.id, (current) => ({ ...current, title }))}
                  />
                  <BlockContentEditor
                    content={block.content}
                    locale={locale}
                    onChange={(content) => updateBlock(block.id, (current) => ({ ...current, content }))}
                  />
                </article>
              ))}
            </div>
          )}

          <div className="subsection-heading profile-add-section">
            <Choice
              label={t.addSection}
              value={newKind}
              options={blockKindOptions(locale)}
              onChange={(value) => setNewKind(value)}
            />
            <div className="profile-add-hint">
              <small>{blockKindHints[locale][newKind]}</small>
              <button type="button" className="secondary-button" onClick={addSection}>
                + {t.addSectionButton}
              </button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

function blockKindOptions(locale: Locale) {
  return (Object.keys(blockKindLabels[locale]) as BlockKind[]).map((kind) => ({
    value: kind,
    label: blockKindLabels[locale][kind],
  }));
}

type UiText = (typeof uiText)["tr"];

function saveText(state: string, t: UiText) {
  switch (state) {
    case "saving":
      return t.saving;
    case "error":
      return t.saveError;
    default:
      return t.saved;
  }
}

const uiText: Record<Locale, {
  loading: string;
  missing: string;
  back: string;
  allProfiles: string;
  profileName: string;
  profileNamePlaceholder: string;
  saving: string;
  saved: string;
  saveError: string;
  undo: string;
  redo: string;
  personalDetails: string;
  personalHint: string;
  fullName: string;
  headline: string;
  headlinePlaceholder: string;
  contact: string;
  contactHint: string;
  addContact: string;
  noContact: string;
  untitledField: string;
  fieldName: string;
  fieldNamePlaceholder: string;
  value: string;
  valuePlaceholder: string;
  sections: string;
  sectionsHint: string;
  noSections: string;
  untitledSection: string;
  sectionTitle: string;
  sectionTitlePlaceholder: string;
  addSection: string;
  addSectionButton: string;
}> = {
  tr: {
    loading: "Yükleniyor…",
    missing: "Profil bulunamadı.",
    back: "Profillere dön",
    allProfiles: "Profiller",
    profileName: "Profil adı",
    profileNamePlaceholder: "Örn. Yazılım, Yöneticilik",
    saving: "Kaydediliyor…",
    saved: "Kaydedildi",
    saveError: "Kaydedilemedi",
    undo: "Geri al",
    redo: "Yinele",
    personalDetails: "Kişisel bilgiler",
    personalHint: "Ad, unvan ve iletişim — CV'lerine taşınacak temel bilgiler.",
    fullName: "Ad soyad",
    headline: "Unvan",
    headlinePlaceholder: "Örn. Kıdemli Yazılım Mühendisi",
    contact: "İletişim",
    contactHint: "E-posta, telefon, konum, bağlantılar.",
    addContact: "Alan ekle",
    noContact: "Henüz iletişim alanı yok.",
    untitledField: "Adsız alan",
    fieldName: "Alan adı",
    fieldNamePlaceholder: "Örn. E-posta",
    value: "Değer",
    valuePlaceholder: "Örn. ad@ornek.com",
    sections: "Bölümler",
    sectionsHint: "Deneyim, eğitim, yetkinlikler — tekrar kullanılabilir içerik havuzun.",
    noSections: "Henüz bölüm yok. Aşağıdan bir tür seçip ekle.",
    untitledSection: "Adsız bölüm",
    sectionTitle: "Bölüm başlığı",
    sectionTitlePlaceholder: "Örn. Deneyim",
    addSection: "Yeni bölüm türü",
    addSectionButton: "Bölüm ekle",
  },
  en: {
    loading: "Loading…",
    missing: "Profile not found.",
    back: "Back to profiles",
    allProfiles: "Profiles",
    profileName: "Profile name",
    profileNamePlaceholder: "e.g. Software, Management",
    saving: "Saving…",
    saved: "Saved",
    saveError: "Could not save",
    undo: "Undo",
    redo: "Redo",
    personalDetails: "Personal details",
    personalHint: "Name, headline and contact — the basics that flow into your CVs.",
    fullName: "Full name",
    headline: "Headline",
    headlinePlaceholder: "e.g. Senior Software Engineer",
    contact: "Contact",
    contactHint: "Email, phone, location, links.",
    addContact: "Add field",
    noContact: "No contact fields yet.",
    untitledField: "Untitled field",
    fieldName: "Field name",
    fieldNamePlaceholder: "e.g. Email",
    value: "Value",
    valuePlaceholder: "e.g. name@example.com",
    sections: "Sections",
    sectionsHint: "Experience, education, skills — your reusable content pool.",
    noSections: "No sections yet. Pick a type below and add one.",
    untitledSection: "Untitled section",
    sectionTitle: "Section title",
    sectionTitlePlaceholder: "e.g. Experience",
    addSection: "New section type",
    addSectionButton: "Add section",
  },
};
