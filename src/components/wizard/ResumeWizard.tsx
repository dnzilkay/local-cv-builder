"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { WizardStepContent, wizardPanelCount } from "@/components/wizard/WizardStepContent";
import { calculateAts } from "@/lib/ats";
import { useWizardDocument } from "@/lib/use-wizard-document";
import { advanceWizard, retreatWizard, setWizardPosition } from "@/lib/wizard";

const steps = [
  { title: "Hedef", hint: "Başvurunu hangi role göre hazırladığını belirle." },
  { title: "Kimlik", hint: "İletişim bilgilerini ve fotoğraf tercihini ekle." },
  { title: "Deneyim", hint: "Yaptığın işi sonuçlarıyla birlikte anlat." },
  { title: "Eğitim", hint: "Eğitim geçmişini kısa ve anlaşılır tut." },
  { title: "Yetkinlikler", hint: "İlanla örtüşen araç ve yöntemleri seç." },
  { title: "Ek bölümler", hint: "Yalnızca sana değer katan bölümleri ekle." },
  { title: "Özet", hint: "Yukarıdaki bilgilerin özünü birkaç cümlede anlat." },
  { title: "Tasarım", hint: "Kendi içeriğini en iyi gösteren şablonu seç." },
] as const;

export function ResumeWizard({ id }: { id: string }) {
  const router = useRouter();
  const { document, saveState, update, flush } = useWizardDocument(id);
  const [moving, setMoving] = useState(false);
  const [error, setError] = useState("");
  const step = document?.wizard?.step ?? 0;
  const panel = document?.wizard?.panel ?? 0;
  const completed = step === 8;

  useEffect(() => {
    if (document) window.document.documentElement.lang = document.locale;
  }, [document]);

  if (!document) {
    return (
      <main className="loading-screen">
        <p>{saveState === "missing" ? "Belge bulunamadı." : "Sihirbaz hazırlanıyor…"}</p>
        <Link href="/builder">CV’lerime dön</Link>
      </main>
    );
  }

  const panelCount = completed ? 1 : wizardPanelCount(document, step);

  async function move(direction: "next" | "back", skipStep = false) {
    if (moving) return;
    setMoving(true);
    setError("");
    try {
      if (!skipStep && direction === "next" && panel < panelCount - 1) {
        await flush((current) => setWizardPosition(current, step, panel + 1));
      } else if (direction === "back" && panel > 0) {
        await flush((current) => setWizardPosition(current, step, panel - 1));
      } else {
        await flush(direction === "next" ? advanceWizard : retreatWizard);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Taslak kaydedilemedi.");
    } finally {
      setMoving(false);
    }
  }

  async function exit() {
    if (moving) return;
    setMoving(true);
    setError("");
    try {
      await flush();
      router.push("/builder");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Taslak kaydedilemedi.");
      setMoving(false);
    }
  }

  async function edit() {
    if (moving) return;
    setMoving(true);
    try {
      await flush((current) => setWizardPosition(current, 8));
      router.push(`/builder/${id}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Taslak kaydedilemedi.");
      setMoving(false);
    }
  }

  const ats = completed ? calculateAts(document) : null;

  return (
    <main className="wizard-shell">
      <header className="wizard-topbar">
        <button type="button" className="wizard-exit" onClick={() => void exit()} disabled={moving}>
          ← CV’lerim
        </button>
        <div className="wizard-brand">
          <strong>CV Sihirbazı</strong>
          <span>{saveLabel(saveState)}</span>
        </div>
        <span className="wizard-step-count">{completed ? "Hazır" : `${step + 1} / ${steps.length}`}</span>
      </header>

      <div className="wizard-progress" aria-hidden="true">
        <span style={{ width: `${completed ? 100 : ((step + 1) / steps.length) * 100}%` }} />
      </div>

      <section className="wizard-stage">
        {completed ? (
          <div className="wizard-complete">
            <span className="wizard-complete-mark">✓</span>
            <p className="eyebrow">Taslak kaydedildi</p>
            <h1>CV’n düzenlemeye hazır.</h1>
            <p>İçeriği editörde inceleyebilir, tasarımı değiştirebilir ve PDF çıktısını doğrulayabilirsin.</p>
            <div className="wizard-score-card">
              <span>İçerik hazırlık puanı</span>
              <strong>{ats?.content ?? 0}<small>/100</small></strong>
              <p>PDF oluşturulduktan sonra ATS okunabilirliği de ölçülecek.</p>
            </div>
            {document.jobDescription.trim() && (
              <p className="wizard-match-score">İlan eşleşmesi: <strong>%{ats?.match ?? 0}</strong></p>
            )}
            {ats && ats.issues.filter((issue) => issue.category === "content").length > 0 && (
              <div className="wizard-complete-issues">
                <strong>Editörde iyileştirebileceklerin</strong>
                <ul>
                  {ats.issues.filter((issue) => issue.category === "content").slice(0, 3).map((issue) => (
                    <li key={issue.id}>{issue.suggestion ?? issue.message}</li>
                  ))}
                </ul>
              </div>
            )}
            <button type="button" className="primary-button" onClick={() => void edit()} disabled={moving}>
              Düzenlemeye geç
            </button>
          </div>
        ) : (
          <div className="wizard-card">
            <div className="wizard-card-heading">
              <span>Adım {step + 1}</span>
              <h1>{steps[step].title}</h1>
              <p>{steps[step].hint}</p>
              {panelCount > 1 && <small>Bu adım · {panel + 1} / {panelCount}</small>}
            </div>
            <WizardStepContent
              document={document}
              step={step}
              panel={panel}
              update={update}
              setPanel={(nextPanel) => update((current) => setWizardPosition(current, step, nextPanel))}
            />
          </div>
        )}
      </section>

      {error && <p className="wizard-error" role="alert">{error}</p>}

      {!completed && (
        <footer className="wizard-footer">
          <button type="button" className="secondary-button" onClick={() => void move("back")} disabled={moving || step === 0}>
            Geri
          </button>
          <button type="button" className="wizard-skip" onClick={() => void move("next", true)} disabled={moving}>
            Bu adımı atla
          </button>
          <button type="button" className="primary-button" onClick={() => void move("next")} disabled={moving}>
            {step === steps.length - 1 ? "CV’yi hazırla" : "Devam et"}
          </button>
        </footer>
      )}
    </main>
  );
}

function saveLabel(state: ReturnType<typeof useWizardDocument>["saveState"]) {
  if (state === "saving") return "Kaydediliyor…";
  if (state === "error") return "Kayıt hatası";
  return "Bu cihazda kayıtlı";
}
