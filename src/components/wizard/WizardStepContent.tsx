"use client";

import { useState } from "react";
import { Field, TextArea, Toggle } from "@/components/editor/fields";
import { TemplateGallery } from "@/components/editor/TemplateGallery";
import { ACTION_VERBS } from "@/lib/bullet-assistant";
import { applyTemplate } from "@/lib/packages";
import { extractSkillSuggestions } from "@/lib/skills";
import {
  addTimelineItem,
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
import type { ResumeDocument, WizardExtra } from "@/types/resume";

type Props = {
  document: ResumeDocument;
  step: number;
  panel: number;
  update: (updater: (current: ResumeDocument) => ResumeDocument) => ResumeDocument | null;
  setPanel: (panel: number) => void;
};

export function wizardPanelCount(document: ResumeDocument, step: number) {
  if (step === 1) return 3;
  if (step === 2) return document.wizard?.noExperience ? 1 : Math.max(1, getTimelineItems(document, "experience").length * 3);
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
    case 7:
      return <DesignStep {...props} />;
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
        <span>Fotoğraflı bir tasarım görmek ister misin?</span>
        <div className="wizard-choice-row">
          {([
            ["without", "Fotoğrafsız"],
            ["with", "Fotoğraflı"],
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
        <small>Türkiye ve kıta Avrupası’nda yaygın · ABD, Kanada ve İngiltere’de önerilmez.</small>
      </div>
    </div>
  );
}

function ExperienceStep({ document, panel, update, setPanel }: Props) {
  const noExperience = document.wizard?.noExperience ?? false;
  const items = getTimelineItems(document, "experience");
  const itemIndex = Math.min(Math.floor(panel / 3), Math.max(0, items.length - 1));
  const section = panel % 3;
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

  const highlights = Array.from({ length: 4 }, (_, index) => item.highlights[index] ?? "");
  const patchHighlight = (index: number, value: string) => {
    const next = [...highlights];
    next[index] = value;
    update((current) => updateTimelineItem(current, "experience", itemIndex, { highlights: next }));
  };

  return (
    <div className="wizard-form-stack compact-gap">
      <div className="wizard-record-bar">
        <span>Deneyim {itemIndex + 1} / {items.length}</span>
        {items.length > 1 && (
          <button type="button" onClick={() => {
            update((current) => removeTimelineItem(current, "experience", itemIndex));
            setPanel(Math.max(0, (itemIndex - 1) * 3));
          }}>Bu kaydı kaldır</button>
        )}
      </div>

      {section === 0 && (
        <>
          <Toggle
            label="Henüz iş deneyimim yok"
            checked={false}
            onChange={(checked) => {
              update((current) => setNoExperience(current, checked));
              setPanel(0);
            }}
          />
          <div className="wizard-form-grid">
            <Field label="Pozisyon" value={item.title} onChange={(title) => update((current) => updateTimelineItem(current, "experience", itemIndex, { title }))} />
            <Field label="Kurum" value={item.organization} onChange={(organization) => update((current) => updateTimelineItem(current, "experience", itemIndex, { organization }))} />
            <Field label="Konum" value={item.location} onChange={(location) => update((current) => updateTimelineItem(current, "experience", itemIndex, { location }))} />
          </div>
        </>
      )}

      {section === 1 && (
        <div className="wizard-form-grid">
          <Field label="Başlangıç" value={item.startDate} placeholder="Örn. Haz 2023" onChange={(startDate) => update((current) => updateTimelineItem(current, "experience", itemIndex, { startDate }))} />
          <Field label="Bitiş" value={item.endDate} placeholder="Devam" onChange={(endDate) => update((current) => updateTimelineItem(current, "experience", itemIndex, { endDate }))} />
          <Field label="Bağlantı" value={item.url} placeholder="İsteğe bağlı" onChange={(url) => update((current) => updateTimelineItem(current, "experience", itemIndex, { url }))} />
        </div>
      )}

      {section === 2 && (
        <>
          <div className="wizard-highlight-grid">
            {highlights.map((highlight, index) => (
              <TextArea
                key={index}
                label={`Sonuç maddesi ${index + 1}${index === 3 ? " · isteğe bağlı" : ""}`}
                value={highlight}
                rows={2}
                placeholder="Ne yaptın → nasıl yaptın → sonuç ne oldu?"
                onChange={(value) => patchHighlight(index, value)}
              />
            ))}
          </div>
          <div className="wizard-guidance-inline">
            <span>Güçlü fiil örnekleri:</span>
            {ACTION_VERBS.tr.map((verb) => <em key={verb}>{verb}</em>)}
            <strong>Bir sayı veya oran ekleyebilir misin?</strong>
          </div>
          {itemIndex === items.length - 1 && (
            <button type="button" className="secondary-button wizard-add-record" onClick={() => {
              update((current) => addTimelineItem(current, "experience"));
              setPanel(items.length * 3);
            }}>
              Başka deneyim ekle
            </button>
          )}
        </>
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
        <Field label="Başlangıç" value={item.startDate} placeholder="2021" onChange={(startDate) => update((current) => updateTimelineItem(current, "education", index, { startDate }))} />
        <Field label="Bitiş" value={item.endDate} placeholder="2025" onChange={(endDate) => update((current) => updateTimelineItem(current, "education", index, { endDate }))} />
      </div>
      <button type="button" className="secondary-button wizard-add-record" onClick={() => {
        update((current) => addTimelineItem(current, "education"));
        setActive(items.length);
      }}>Başka eğitim ekle</button>
    </div>
  );
}

function SkillsStep({ document, update }: Props) {
  const groupLabels = ["Diller", "Araçlar", "Yöntemler"];
  const allSkills = getWizardBlock(document, "skills")?.content;
  const existing = allSkills?.kind === "tags" ? allSkills.groups.flatMap((group) => group.tags) : [];
  const suggestions = extractSkillSuggestions(document.jobDescription, existing, 12, document.targetRole);

  return (
    <div className="wizard-form-stack compact-gap">
      <div className="wizard-form-grid">
        {groupLabels.map((label) => (
          <Field
            key={label}
            label={label}
            value={getSkillGroup(document, label).join(", ")}
            placeholder={label === "Araçlar" ? "Figma, Excel, React" : label === "Diller" ? "Türkçe, İngilizce" : "Agile, Kullanıcı araştırması"}
            hint="Virgülle ayırabilirsin."
            onChange={(value) => update((current) => setSkillGroup(current, label, value.split(",")))}
          />
        ))}
      </div>
      {document.jobDescription.trim() ? (
        <div className="wizard-suggestion-block">
          <strong>İlandan öneriler</strong>
          <p>Yalnızca gerçekten sahip olduklarını ekle.</p>
          <div>
            {suggestions.length ? suggestions.map((suggestion) => (
              <button type="button" key={suggestion} onClick={() => update((current) => {
                const currentTags = getSkillGroup(current, "İlandan");
                return setSkillGroup(current, "İlandan", [...currentTags, suggestion]);
              })}>+ {suggestion}</button>
            )) : <span>Eklenebilecek yeni bir anahtar kelime bulunamadı.</span>}
          </div>
        </div>
      ) : (
        <p className="wizard-note">İlan eklemediğin için Diller, Araçlar ve Yöntemler başlıklarını kullanabilirsin.</p>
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
          <Field label="Başlangıç" value={item.startDate} placeholder="2025" onChange={(startDate) => update((current) => updateTimelineItem(current, extra, 0, { startDate }))} />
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
  return (
    <div className="wizard-form-stack">
      <div className="wizard-guidance-card summary-guide">
        <strong>İskelet</strong>
        <p><code>{"{yıl} yıllık {alan} deneyimi · {ilk iki yetkinlik} · {en güçlü sonuç}"}</code></p>
        <small>Örn. “Beş yıllık e-ticaret deneyimimle React ve TypeScript tabanlı ürünlerde dönüşüm oranını artıran akışlar geliştirdim.”</small>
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

function DesignStep({ document, update }: Props) {
  const preference = document.wizard?.photoPreference ?? "undecided";
  return (
    <TemplateGallery
      locale={document.locale}
      actionLabel="Bu tasarımı seç"
      onApply={(template) => update((current) => applyTemplate(current, template))}
      previewWidth={112}
      sourceDocument={document}
      showPageCount
      initialPhotoFilter={preference === "with" ? "with" : "without"}
      compact
    />
  );
}
