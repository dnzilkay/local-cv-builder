"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { MeasureLayer } from "@/components/preview/ResumePreview";
import { useResumeLayout } from "@/components/preview/useResumeLayout";
import { WizardStepContent, wizardPanelCount } from "@/components/wizard/WizardStepContent";
import { calculateAts } from "@/lib/ats";
import { fitToPages } from "@/lib/layout/fit";
import { useWizardDocument } from "@/lib/use-wizard-document";
import {
  advanceWizard,
  retreatWizard,
  setWizardPosition,
  WIZARD_COMPLETION_STEP,
} from "@/lib/wizard";
import { saveProfile } from "@/lib/db";
import { documentToProfile } from "@/lib/defaults";
import type { PageSetup, ResumeDocument, Theme } from "@/types/resume";

const steps = [
  { title: "Hedef", hint: "Başvurunu hangi role göre hazırladığını belirle." },
  { title: "Kimlik", hint: "İletişim bilgilerini ve fotoğraf tercihini ekle." },
  { title: "Deneyim", hint: "Yaptığın işi sonuçlarıyla birlikte anlat." },
  { title: "Eğitim", hint: "Eğitim geçmişini kısa ve anlaşılır tut." },
  { title: "Yetkinlikler", hint: "İlanla örtüşen araç ve yöntemleri seç." },
  { title: "Ek bölümler", hint: "Yalnızca sana değer katan bölümleri ekle." },
  { title: "Özet", hint: "Yukarıdaki bilgilerin özünü birkaç cümlede anlat." },
] as const;

export function ResumeWizard({ id }: { id: string }) {
  const router = useRouter();
  const { document, saveState, update, flush } = useWizardDocument(id);
  const [moving, setMoving] = useState(false);
  const [error, setError] = useState("");
  const [profileNote, setProfileNote] = useState("");
  const step = document?.wizard?.step ?? 0;
  const panel = document?.wizard?.panel ?? 0;
  // Eski taslaklarda tamamlanmış adım 8 olarak saklanmış olabilir. Yeni akışta
  // tasarım seçimi editöre taşındığı için 7 ve üzeri tamamlanmış kabul edilir.
  const completed = step >= WIZARD_COMPLETION_STEP;

  useEffect(() => {
    if (document) window.document.documentElement.lang = document.locale;
  }, [document]);

  if (!document) {
    return (
      <main className="loading-screen">
        <p>{saveState === "missing" ? "Belge bulunamadı." : "Sihirbaz hazırlanıyor…"}</p>
        <Link href="/resumes">CV’lerime dön</Link>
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
      } else if (direction === "back" && step > 0) {
        // Önceki adıma dönerken onun ilk paneline değil son paneline in: kullanıcı
        // az önce oradan geldi, başa atmak yaptığı işi geride bırakmış gibi görünüyordu.
        await flush((current) => {
          const previous = step - 1;
          return setWizardPosition(current, previous, Math.max(0, wizardPanelCount(current, previous) - 1));
        });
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
      router.push("/resumes");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Taslak kaydedilemedi.");
      setMoving(false);
    }
  }

  /**
   * "Her yol profile akar": sihirbaz bitişinde kullanıcı, girdiği bilgileri tekrar
   * kullanılabilir bir profile kaydedebilir. Belge CV olarak kalır; profil bilgilerin
   * kanonik evi olur ve sonraki CV'ler ondan türetilir. Ad kullanıcıya sorulur.
   */
  async function saveToProfile() {
    if (!document || moving) return;
    const name = window.prompt("Bu bilgileri hangi profil adıyla kaydedelim?", document.header.fullName || document.title)?.trim();
    if (!name) return;
    setProfileNote("");
    try {
      await flush();
      const profile = await saveProfile(documentToProfile(document, name));
      setProfileNote(`“${profile.name}” profiline kaydedildi. Dashboard’dan yeni CV’ler türetebilirsin.`);
    } catch (caught) {
      setProfileNote(caught instanceof Error ? caught.message : "Profil kaydedilemedi.");
    }
  }

  async function edit() {
    if (moving) return;
    setMoving(true);
    try {
      await flush((current) => setWizardPosition(current, WIZARD_COMPLETION_STEP));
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

            <WizardPageFit document={document} onFit={(patch) => update((current) => ({ ...current, ...patch }))} />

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
            <div className="wizard-complete-actions">
              <button type="button" className="primary-button" onClick={() => void edit()} disabled={moving}>
                Düzenlemeye geç
              </button>
              <button type="button" className="secondary-button" onClick={() => void saveToProfile()} disabled={moving}>
                Bilgileri profile kaydet
              </button>
            </div>
            {profileNote && <p className="wizard-profile-note" role="status">{profileNote}</p>}
          </div>
        ) : (
          <div className="wizard-card">
            <div className="wizard-card-heading">
              <span>Adım {step + 1}</span>
              <h1>{steps[step].title}</h1>
              <p>{steps[step].hint}</p>
              {panelCount > 1 && <small>{steps[step].title} · {panel + 1} / {panelCount}</small>}
            </div>
            {/* Başlık sabit; yalnızca gövde kaydırılır, uzun formlar kırpılmasın. */}
            <div className="wizard-card-body">
              <WizardStepContent
                document={document}
                step={step}
                panel={panel}
                update={update}
                setPanel={(nextPanel) => update((current) => setWizardPosition(current, step, nextPanel))}
              />
            </div>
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
            Bu bölümü atla
          </button>
          <button type="button" className="primary-button" onClick={() => void move("next")} disabled={moving}>
            {step === steps.length - 1 ? "CV’yi hazırla" : "Devam et"}
          </button>
        </footer>
      )}
    </main>
  );
}

/**
 * Sihirbaz bitiminde gerçek sayfa sayısını ölçer ve hedefi aşıyorsa tek tıkla
 * sığdırmayı önerir. Bu uyarı olmadan kullanıcı, ikinci sayfasının neredeyse
 * tamamı boş olan bir CV'yi fark etmeden indirebiliyordu.
 */
function WizardPageFit({
  document,
  onFit,
}: {
  document: ResumeDocument;
  onFit: (patch: { theme: Theme; page: PageSetup }) => void;
}) {
  const [message, setMessage] = useState("");
  const { document: measured, atoms, geometry, layout, measureRef } = useResumeLayout(document);
  const overLimit = layout.pageCount > document.page.maxPages;

  function fit() {
    const totalUsed =
      (layout.pageCount - 1) * geometry.contentHeight +
      (geometry.contentHeight - layout.remainingOnLastPage);
    const result = fitToPages({
      theme: document.theme,
      page: document.page,
      totalUsed,
      allowed: document.page.maxPages * geometry.contentHeight,
    });
    if (!result.changed) {
      setMessage("Bu içerik tek sayfaya sığmıyor; editörde bölüm kısaltman gerekebilir.");
      return;
    }
    onFit({
      theme: { ...document.theme, ...result.theme },
      page: { ...document.page, ...result.page },
    });
    setMessage(
      result.fullyFits
        ? "Yerleşim hedef sayfa sayısına göre yeniden ölçeklendi."
        : "Bir adım küçültüldü; hâlâ taşıyorsa editörde içerik kısaltabilirsin.",
    );
  }

  return (
    <>
      <MeasureLayer atoms={atoms} document={measured} geometry={geometry} containerRef={measureRef} />
      {overLimit ? (
        <div className="wizard-page-warning">
          <strong>
            CV’n {layout.pageCount} sayfa oldu; hedefin {document.page.maxPages} sayfa.
          </strong>
          <p>Son sayfa büyük ölçüde boş kalırsa başvuruda özensiz görünür.</p>
          <button type="button" className="secondary-button" onClick={fit}>
            {document.page.maxPages} sayfaya sığdır
          </button>
          {message && <small role="status">{message}</small>}
        </div>
      ) : (
        message && <p className="wizard-page-ok" role="status">{message}</p>
      )}
    </>
  );
}

function saveLabel(state: ReturnType<typeof useWizardDocument>["saveState"]) {
  if (state === "saving") return "Kaydediliyor…";
  if (state === "error") return "Kayıt hatası";
  return "Bu cihazda kayıtlı";
}
