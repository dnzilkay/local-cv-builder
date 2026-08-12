"use client";

import { useState } from "react";
import { Choice, Field, MonthYearField, TagsField, TextArea, Toggle } from "@/components/editor/fields";
import { loadPortrait } from "@/lib/photo";
import { findBrokenSentence, resplitHighlights } from "@/lib/sentences";
import { extractSkillSuggestions } from "@/lib/skills";
import { buildSummaryGuidance } from "@/lib/summary-guidance";
import {
  addTimelineItem,
  addSuggestedSkill,
  getContactValue,
  getPairItem,
  getSkillGroup,
  getSummary,
  getTimelineItems,
  getWizardBlock,
  removeTimelineItem,
  setContactValue,
  setNoExperience,
  setSkillGroup,
  setSummary,
  toggleWizardExtra,
  updatePairItem,
  updateTimelineItem,
} from "@/lib/wizard-document";
import { hasPortrait, type HeaderPhoto, type ResumeDocument, type WizardExtra } from "@/types/resume";

type Props = {
  document: ResumeDocument;
  step: number;
  panel: number;
  update: (updater: (current: ResumeDocument) => ResumeDocument) => ResumeDocument | null;
  setPanel: (panel: number) => void;
};

export function wizardPanelCount(document: ResumeDocument, step: number) {
  if (step === 1) return 3;
  // Her deneyim tek bir kaydırılabilir formdur; alanları ayrı panellere bölmek
  // gereksiz tıklama üretiyordu. Panel sayısı = kayıt sayısı.
  if (step === 2) return document.wizard?.noExperience ? 1 : Math.max(1, getTimelineItems(document, "experience").length);
  if (step === 5) return 1 + (document.wizard?.selectedExtras.length ?? 0);
  return 1;
}

export function WizardStepContent(props: Props) {
  switch (props.step) {
    case 0:
      return <TargetStep {...props} />;
    case 1:
      return <IdentityStep {...props} />;
    case 2:
      return <ExperienceStep {...props} />;
    case 3:
      return <EducationStep {...props} />;
    case 4:
      return <SkillsStep {...props} />;
    case 5:
      return <ExtrasStep {...props} />;
    case 6:
      return <SummaryStep {...props} />;
    default:
      return null;
  }
}

function TargetStep({ document, update }: Props) {
  return (
    <div className="wizard-form-stack">
      <Field
        label="Hedef pozisyon"
        value={document.targetRole}
        placeholder="Örn. Frontend Developer"
        onChange={(targetRole) => update((current) => ({ ...current, targetRole }))}
      />
      <TextArea
        label="İlan metni"
        value={document.jobDescription}
        rows={7}
        placeholder="İstersen başvuracağın ilanı buraya yapıştır. Sonraki adımlarda anahtar kelimeleri birlikte göreceğiz."
        onChange={(jobDescription) => update((current) => ({ ...current, jobDescription }))}
      />
      <p className="wizard-note">Bu adım tamamen isteğe bağlıdır. Atladığında akış kesilmez.</p>
    </div>
  );
}

function IdentityStep({ document, panel, update }: Props) {
  if (panel === 0) {
    return (
      <div className="wizard-form-stack">
        <Field
          label="Ad soyad"
          value={document.header.fullName}
          placeholder="Adın ve soyadın"
          onChange={(fullName) => update((current) => ({ ...current, header: { ...current.header, fullName } }))}
        />
        <Field
          label="Mesleki ünvan"
          value={document.header.headline}
          placeholder="Örn. Ürün Tasarımcısı"
          onChange={(headline) => update((current) => ({ ...current, header: { ...current.header, headline } }))}
        />
      </div>
    );
  }

  if (panel === 1) {
    const email = getContactValue(document, "email");
    const emailWarning = email && !/^\S+@\S+\.\S+$/.test(email);
    return (
      <div className="wizard-form-grid">
        <Field
          label="E-posta"
          type="email"
          value={email}
          hint={emailWarning ? "E-posta biçimini kontrol edebilirsin; bu uyarı ilerlemeyi engellemez." : undefined}
          onChange={(value) => update((current) => setContactValue(current, "email", value))}
        />
        <Field
          label="Telefon"
          type="tel"
          value={getContactValue(document, "phone")}
          onChange={(value) => update((current) => setContactValue(current, "phone", value))}
        />
        <Field
          label="Konum"
          value={getContactValue(document, "location")}
          placeholder="İstanbul, Türkiye"
          onChange={(value) => update((current) => setContactValue(current, "location", value))}
        />
      </div>
    );
  }

  const preference = document.wizard?.photoPreference ?? "undecided";
  return (
    <div className="wizard-form-stack compact-gap">
      <div className="wizard-form-grid">
        <Field
          label="LinkedIn"
          value={getContactValue(document, "linkedin")}
          placeholder="linkedin.com/in/kullanici"
          onChange={(value) => update((current) => setContactValue(current, "linkedin", value))}
        />
        <Field
          label="GitHub"
          value={getContactValue(document, "github")}
          placeholder="github.com/kullanici"
          onChange={(value) => update((current) => setContactValue(current, "github", value))}
        />
        <Field
          label="Web sitesi / portfolyo"
          value={getContactValue(document, "website")}
          placeholder="portfolyo.example"
          onChange={(value) => update((current) => setContactValue(current, "website", value))}
        />
      </div>
      <div className="wizard-choice-block">
        <span>CV’ne fotoğraf eklemek ister misin?</span>
        <div className="wizard-choice-row">
          {([
            ["without", "Fotoğrafsız"],
            ["with", "Fotoğraf ekle"],
            ["undecided", "Henüz karar vermedim"],
          ] as const).map(([value, label]) => (
            <button
              type="button"
              key={value}
              className={preference === value ? "active" : ""}
              onClick={() => update((current) => current.wizard
                ? { ...current, wizard: { ...current.wizard, photoPreference: value } }
                : current)}
            >
              {label}
            </button>
          ))}
        </div>
        <small>Türkiye ve kıta Avrupası’nda yaygın · Fotoğrafı seçtiğin temel şablona editörde ekleyebilirsin.</small>
      </div>

      {preference === "with" && (
        <WizardPhotoField
          photo={document.header.photo}
          onChange={(photo) => update((current) => ({ ...current, header: { ...current.header, photo } }))}
        />
      )}
    </div>
  );
}

const WIZARD_PHOTO_DEFAULTS = { shape: "circle", size: 28, position: "left" } as const;

/**
 * Sihirbazda fotoğraf yükleme. Portre, ayrı bir şablon kategorisi değildir;
 * kullanıcı seçtiği dört temel görünümden herhangi birine görsel ekleyebilir.
 */
function WizardPhotoField({
  photo,
  onChange,
}: {
  photo: HeaderPhoto | null;
  onChange: (photo: HeaderPhoto | null) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const uploaded = hasPortrait(photo);

  async function pick(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const { dataUrl } = await loadPortrait(file);
      onChange({ ...WIZARD_PHOTO_DEFAULTS, ...(photo ?? {}), dataUrl });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Görsel yüklenemedi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="wizard-photo-block">
      <div className="wizard-photo-preview" data-shape={photo?.shape ?? "circle"}>
        {uploaded ? (
          // Data URL olduğu için next/image'ın optimizasyonuna konu değil.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo.dataUrl} alt="Yüklenen portre" />
        ) : (
          <span aria-hidden="true">👤</span>
        )}
      </div>
      <div className="wizard-photo-controls">
        <strong>{uploaded ? "Fotoğrafın hazır" : "Fotoğrafını ekle"}</strong>
        <p>
          {uploaded
            ? "Kadrajı ve boyutu editörde ayarlayabilirsin."
            : "Kare olarak kırpılır ve yalnızca bu cihazda saklanır."}
        </p>
        <div className="wizard-photo-actions">
          <label className="secondary-button">
            {busy ? "İşleniyor…" : uploaded ? "Değiştir" : "Fotoğraf seç"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              onChange={(event) => {
                void pick(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
          </label>
          {uploaded && (
            <button type="button" className="danger-text small-button" onClick={() => onChange({ ...photo, dataUrl: null })}>
              Kaldır
            </button>
          )}
        </div>
        {error && <p className="wizard-photo-error" role="alert">{error}</p>}
        {!uploaded && !busy && (
          <small>Şimdi eklemezsen seçtiğin şablona editörden sonra da ekleyebilirsin.</small>
        )}
      </div>
    </div>
  );
}

/** CV dilinde "hâlâ çalışıyor" değeri; örnek veriyle aynı sözcükler. */
const ONGOING: Record<ResumeDocument["locale"], string> = { tr: "Devam", en: "Present" };

function ExperienceStep({ document, panel, update, setPanel }: Props) {
  const [optionalDetails, setOptionalDetails] = useState<Record<string, boolean>>({});
  const locale = document.locale;
  const noExperience = document.wizard?.noExperience ?? false;
  const items = getTimelineItems(document, "experience");
  const itemIndex = Math.min(panel, Math.max(0, items.length - 1));
  const item = items[itemIndex];

  if (noExperience || !item) {
    return (
      <div className="wizard-form-stack">
        <Toggle
          label="Henüz iş deneyimim yok"
          checked={noExperience}
          onChange={(checked) => {
            update((current) => setNoExperience(current, checked));
            setPanel(0);
          }}
        />
        <div className="wizard-guidance-card">
          <strong>Bu bir eksik değil.</strong>
          <p>Ek bölümler adımında stajlarını veya projelerini seçebilirsin. Proje sonuçların içerik puanına katkı verir.</p>
        </div>
      </div>
    );
  }

  // Maddeler tek bir yazı alanında tutulur: her satır bir madde. Sabit sayıda
  // kutu sunulduğunda kullanıcılar bunları aynı yazının devamı sanıp cümle
  // ortasında atlıyor ve CV'de yarım maddeler oluşuyordu.
  const ongoingToken = ONGOING[locale];
  const isOngoing = item.endDate.trim().toLocaleLowerCase(locale) === ongoingToken.toLocaleLowerCase(locale);
  const highlightText = item.highlights.join("\n");
  const bullets = item.highlights.map((line) => line.trim()).filter(Boolean);
  const brokenIndex = findBrokenSentence(bullets);
  const patch = (fields: Partial<typeof item>) =>
    update((current) => updateTimelineItem(current, "experience", itemIndex, fields));
  const setHighlights = (next: string[]) => patch({ highlights: next });

  return (
    <div className="wizard-form-stack compact-gap">
      <div className="wizard-record-bar">
        {/* Sekmeler eski kayıtlara dönmeyi görünür kılar; panel = kayıt indeksi. */}
        <div className="wizard-record-tabs">
          {items.map((entry, entryIndex) => (
            <button
              type="button"
              className={entryIndex === itemIndex ? "active" : ""}
              key={entry.id}
              onClick={() => setPanel(entryIndex)}
            >
              {entry.title || `Deneyim ${entryIndex + 1}`}
            </button>
          ))}
        </div>
        {items.length > 1 && (
          <button type="button" onClick={() => {
            update((current) => removeTimelineItem(current, "experience", itemIndex));
            setPanel(Math.max(0, itemIndex - 1));
          }}>Bu kaydı kaldır</button>
        )}
      </div>

      <Toggle
        label="Henüz iş deneyimim yok"
        checked={false}
        onChange={(checked) => {
          update((current) => setNoExperience(current, checked));
          setPanel(0);
        }}
      />

      <div className="wizard-form-grid">
        <Field label="Pozisyon" value={item.title} onChange={(title) => patch({ title })} />
        <Field label="Kurum" value={item.organization} onChange={(organization) => patch({ organization })} />
      </div>

      <TextArea
        label="Neler yaptın?"
        value={highlightText}
        rows={6}
        placeholder="Ne yaptın → nasıl yaptın → sonuç ne oldu? Serbestçe yazabilirsin."
        hint="Her satır bir madde olur. Uzun bir metin yazdıysan aşağıdaki düğmeyle cümlelere ayırabilirsin."
        onChange={(value) => setHighlights(value.split("\n"))}
      />

      <details
        className="wizard-optional-fields"
        open={optionalDetails[item.id] ?? Boolean(item.startDate || item.endDate || item.location || item.url)}
        onToggle={(event) => {
          // React, durum güncelleyicisini olay işleyicisi tamamlandıktan sonra
          // çalıştırabilir; o noktada SyntheticEvent.currentTarget artık null'dır.
          const open = event.currentTarget.open;
          setOptionalDetails((current) => ({
            ...current,
            [item.id]: open,
          }));
        }}
      >
        <summary>
          <span>Tarih, konum ve bağlantı</span>
          <small>Sonra da ekleyebilirsin</small>
        </summary>
        <div className="wizard-optional-fields-body">
          <div className="wizard-form-grid">
            <MonthYearField label="Başlangıç" value={item.startDate} locale={locale} onChange={(startDate) => patch({ startDate })} />
            {!isOngoing && (
              <MonthYearField label="Bitiş" value={item.endDate} locale={locale} onChange={(endDate) => patch({ endDate })} />
            )}
          </div>
          <Toggle
            label="Hâlâ bu işte çalışıyorum"
            checked={isOngoing}
            onChange={(checked) => patch({ endDate: checked ? ongoingToken : "" })}
          />
          <div className="wizard-form-grid">
            <Field label="Konum" value={item.location} onChange={(location) => patch({ location })} />
            <Choice
              label="Konum yerleşimi"
              value={item.locationAlign ?? "left"}
              options={[
                { value: "left", label: "Solda" },
                { value: "right", label: "Sağda" },
              ]}
              onChange={(locationAlign) => patch({ locationAlign })}
            />
            <Field label="Bağlantı" value={item.url} placeholder="https://…" onChange={(url) => patch({ url })} />
          </div>
        </div>
      </details>

      <div className="wizard-bullet-tools">
        <button
          type="button"
          className="secondary-button"
          disabled={bullets.length === 0}
          onClick={() => setHighlights(resplitHighlights(item.highlights))}
        >
          Cümlelere göre ayır
        </button>
        {brokenIndex >= 0 && (
          <p className="wizard-bullet-warning" role="status">
            {bullets.length} maddeden {brokenIndex + 1}.’si cümle ortasında bitiyor. Düğmeye basarak
            düzeltebilirsin.
          </p>
        )}
      </div>

      {bullets.length > 0 && (
        <div className="wizard-bullet-preview">
          <strong>CV’de böyle görünecek</strong>
          <ul>
            {bullets.map((bullet, index) => (
              <li key={index} data-broken={index === brokenIndex || undefined}>{bullet}</li>
            ))}
          </ul>
        </div>
      )}

      {itemIndex === items.length - 1 && (
        <button type="button" className="secondary-button wizard-add-record" onClick={() => {
          update((current) => addTimelineItem(current, "experience"));
          setPanel(items.length);
        }}>
          Başka deneyim ekle
        </button>
      )}
    </div>
  );
}

function EducationStep({ document, update }: Props) {
  const items = getTimelineItems(document, "education");
  const [active, setActive] = useState(0);
  const index = Math.min(active, Math.max(0, items.length - 1));
  const item = items[index];
  if (!item) return null;

  return (
    <div className="wizard-form-stack compact-gap">
      <div className="wizard-record-bar">
        <div className="wizard-record-tabs">
          {items.map((entry, itemIndex) => (
            <button type="button" className={itemIndex === index ? "active" : ""} key={entry.id} onClick={() => setActive(itemIndex)}>
              {entry.title || `Eğitim ${itemIndex + 1}`}
            </button>
          ))}
        </div>
        {items.length > 1 && <button type="button" onClick={() => {
          update((current) => removeTimelineItem(current, "education", index));
          setActive(Math.max(0, index - 1));
        }}>Kaldır</button>}
      </div>
      <div className="wizard-form-grid">
        <Field label="Derece / program" value={item.title} placeholder="Bilgisayar Mühendisliği, Lisans" onChange={(title) => update((current) => updateTimelineItem(current, "education", index, { title }))} />
        <Field label="Kurum" value={item.organization} onChange={(organization) => update((current) => updateTimelineItem(current, "education", index, { organization }))} />
        <MonthYearField label="Başlangıç" value={item.startDate} locale={document.locale} onChange={(startDate) => update((current) => updateTimelineItem(current, "education", index, { startDate }))} />
        <MonthYearField label="Bitiş" value={item.endDate} locale={document.locale} onChange={(endDate) => update((current) => updateTimelineItem(current, "education", index, { endDate }))} />
      </div>
      <button type="button" className="secondary-button wizard-add-record" onClick={() => {
        update((current) => addTimelineItem(current, "education"));
        setActive(items.length);
      }}>Başka eğitim ekle</button>
    </div>
  );
}

function SkillsStep({ document, update }: Props) {
  // "Diller" burada yer almaz: ek bölümlerdeki Diller bölümüyle aynı şeyi
  // anlatıyor ve ikisi de doldurulduğunda CV'de iki kez görünüyordu.
  const groupLabels = document.locale === "tr" ? ["Araçlar", "Yöntemler"] : ["Tools", "Methods"];
  const allSkills = getWizardBlock(document, "skills")?.content;
  const existing = allSkills?.kind === "tags" ? allSkills.groups.flatMap((group) => group.tags) : [];
  const suggestions = extractSkillSuggestions(
    document.jobDescription,
    existing,
    12,
    document.targetRole,
    document.locale,
  );

  return (
    <div className="wizard-form-stack compact-gap">
      <div className="wizard-form-grid">
        {groupLabels.map((label) => (
          <TagsField
            key={label}
            label={label}
            tags={getSkillGroup(document, label)}
            locale={document.locale}
            placeholder={label === groupLabels[0] ? "Örn. Figma veya Excel" : "Örn. Agile veya kullanıcı araştırması"}
            hint="Yazmaya başla; öneriyi seç veya Enter’a bas."
            onCommit={(tags) => update((current) => setSkillGroup(current, label, tags))}
          />
        ))}
      </div>
      {document.jobDescription.trim() ? (
        <div className="wizard-suggestion-block">
          <strong>İlandan öneriler</strong>
          <p>Yalnızca gerçekten sahip olduklarını ekle.</p>
          <div>
            {suggestions.length ? suggestions.map((suggestion) => (
              <button
                type="button"
                key={suggestion}
                onClick={() => update((current) => addSuggestedSkill(current, suggestion))}
              >+ {suggestion}</button>
            )) : <span>Eklenebilecek yeni bir anahtar kelime bulunamadı.</span>}
          </div>
        </div>
      ) : (
        <p className="wizard-note">İlan eklemediğin için Araçlar ve Yöntemler başlıklarını kullanabilirsin. Konuştuğun diller için ek bölümlerdeki “Diller” adımını kullan.</p>
      )}
    </div>
  );
}

const extraMeta: Record<WizardExtra, { label: string; hint: string }> = {
  projects: { label: "Projeler", hint: "Kişisel, okul veya açık kaynak" },
  certifications: { label: "Sertifikalar", hint: "Kurum, tarih ve bağlantı" },
  languages: { label: "Diller", hint: "Dil ve seviye" },
  volunteering: { label: "Gönüllülük", hint: "Rol, kurum ve katkı" },
  publications: { label: "Yayınlar", hint: "Başlık, yayın ve tarih" },
  awards: { label: "Ödüller", hint: "Ödül, veren kurum ve tarih" },
};

function ExtrasStep({ document, panel, update }: Props) {
  const selected = document.wizard?.selectedExtras ?? [];
  if (panel === 0) {
    return (
      <div className="wizard-extra-grid">
        {(Object.keys(extraMeta) as WizardExtra[]).map((extra) => {
          const active = selected.includes(extra);
          return (
            <button type="button" key={extra} className={active ? "active" : ""} onClick={() => update((current) => toggleWizardExtra(current, extra))}>
              <span>{active ? "✓" : "+"}</span>
              <strong>{extraMeta[extra].label}</strong>
              <small>{extraMeta[extra].hint}</small>
            </button>
          );
        })}
      </div>
    );
  }

  const extra = selected[panel - 1];
  return extra ? <ExtraMiniForm document={document} extra={extra} update={update} /> : null;
}

function ExtraMiniForm({ document, extra, update }: { document: ResumeDocument; extra: WizardExtra; update: Props["update"] }) {
  if (extra === "projects" || extra === "volunteering") {
    const item = getTimelineItems(document, extra)[0];
    if (!item) return null;
    const highlights = Array.from({ length: 3 }, (_, index) => item.highlights[index] ?? "");
    return (
      <div className="wizard-form-stack compact-gap">
        <div className="wizard-mini-heading"><span>{extraMeta[extra].label}</span><small>İlk kaydı ekle; devamını editörde çoğaltabilirsin.</small></div>
        <div className="wizard-form-grid">
          <Field label={extra === "projects" ? "Proje adı" : "Rol"} value={item.title} onChange={(title) => update((current) => updateTimelineItem(current, extra, 0, { title }))} />
          <Field label={extra === "projects" ? "Bağlam / ekip" : "Kurum"} value={item.organization} onChange={(organization) => update((current) => updateTimelineItem(current, extra, 0, { organization }))} />
          <MonthYearField label="Başlangıç" value={item.startDate} locale={document.locale} onChange={(startDate) => update((current) => updateTimelineItem(current, extra, 0, { startDate }))} />
        </div>
        <div className="wizard-highlight-grid three">
          {highlights.map((value, index) => (
            <TextArea key={index} label={`Sonuç ${index + 1}`} rows={2} value={value} placeholder="Ne yaptın → nasıl → sonuç" onChange={(text) => {
              const next = [...highlights];
              next[index] = text;
              update((current) => updateTimelineItem(current, extra, 0, { highlights: next }));
            }} />
          ))}
        </div>
      </div>
    );
  }

  const pair = getPairItem(document, extra);
  if (!pair) return null;
  const labels = pairLabels(extra);
  return (
    <div className="wizard-form-stack">
      <div className="wizard-mini-heading"><span>{extraMeta[extra].label}</span><small>İlk kaydı ekle; devamını editörde çoğaltabilirsin.</small></div>
      <div className="wizard-form-grid">
        <Field label={labels.name} value={pair.name} onChange={(name) => update((current) => updatePairItem(current, extra, { name }))} />
        <Field label={labels.detail} value={pair.detail} onChange={(detail) => update((current) => updatePairItem(current, extra, { detail }))} />
        <Field label={labels.meta} value={pair.meta} onChange={(meta) => update((current) => updatePairItem(current, extra, { meta }))} />
        <Field label="Bağlantı" value={pair.url} placeholder="İsteğe bağlı" onChange={(url) => update((current) => updatePairItem(current, extra, { url }))} />
      </div>
    </div>
  );
}

function pairLabels(extra: WizardExtra) {
  if (extra === "languages") return { name: "Dil", detail: "Seviye", meta: "Sınav / puan" };
  if (extra === "certifications") return { name: "Sertifika", detail: "Veren kurum", meta: "Tarih" };
  if (extra === "publications") return { name: "Yayın başlığı", detail: "Yayın / mecra", meta: "Tarih" };
  return { name: "Ödül", detail: "Veren kurum", meta: "Tarih" };
}

function SummaryStep({ document, update }: Props) {
  const summary = getSummary(document);
  const guidance = buildSummaryGuidance(document);
  return (
    <div className="wizard-form-stack">
      <div className="summary-guide">
        <div className="summary-guide-heading">
          <strong>Özetini üç kısa parçayla kur</strong>
          <p>Hazır bir kalıp yerine CV’ne eklediğin gerçek bilgileri kullan.</p>
        </div>
        <ol>
          <SummaryGuideItem
            index="1"
            title="Rolün ve odağın"
            value={guidance.role}
            empty="Hedef pozisyon veya mesleki ünvan ekle."
          />
          <SummaryGuideItem
            index="2"
            title="Öne çıkan yetkinliklerin"
            value={guidance.skills.join(" · ")}
            empty="Yetkinlikler adımında en güçlü iki alanını ekle."
          />
          <SummaryGuideItem
            index="3"
            title="Kanıtlayan sonucun"
            value={guidance.result}
            empty="Deneyim adımına sayı veya ölçü içeren bir sonuç ekle."
          />
        </ol>
        {guidance.suggestion && (
          <div className="summary-suggestion">
            <span>CV’ndeki bilgilere göre başlangıç</span>
            <p>{guidance.suggestion}</p>
            <button
              type="button"
              className="secondary-button"
              onClick={() => update((current) => setSummary(current, guidance.suggestion))}
            >
              {summary.trim() ? "Özeti bu öneriyle değiştir" : "Bu öneriyi kullan"}
            </button>
          </div>
        )}
      </div>
      <TextArea
        label="Profesyonel özet"
        value={summary}
        rows={7}
        placeholder="Kendi cümlelerinle 2–3 sonuç odaklı cümle yaz."
        hint={`${summary.trim().length} karakter · İçerik puanı için 120 karakter önerilir.`}
        onChange={(text) => update((current) => setSummary(current, text))}
      />
    </div>
  );
}

function SummaryGuideItem({
  index,
  title,
  value,
  empty,
}: {
  index: string;
  title: string;
  value: string;
  empty: string;
}) {
  return (
    <li data-ready={value ? true : undefined}>
      <span>{value ? "✓" : index}</span>
      <div>
        <strong>{title}</strong>
        <p>{value || empty}</p>
      </div>
    </li>
  );
}
