"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { buildAiImportPrompt } from "@/lib/ai-import";
import type { Locale } from "@/types/resume";

/**
 * "Hazır CV'ni içe aktar" penceresi. İki aşamalıdır: (1) hazır metni panoya
 * kopyala ve kendi kullandığın bir AI aracına (ChatGPT, Claude…) yapıştır,
 * (2) aracın verdiği cevabı buraya yapıştırıp içe aktar. AI'ı biz çağırmayız —
 * uygulama CV'yi kendi sunucusuna göndermez; seçilen üçüncü tarafın gizlilik
 * koşulları geçerlidir. Adımların ayrı ekranlarda olması, her ekranda tek bir işe
 * odaklanmayı ve metinlerin okunur kalmasını sağlar.
 */
export function AiImportDialog({
  locale,
  onClose,
  onImport,
}: {
  locale: Locale;
  onClose: () => void;
  onImport: (text: string) => Promise<void>;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const text = aiImportText[locale];
  const prompt = useMemo(() => buildAiImportPrompt(locale), [locale]);
  const [step, setStep] = useState<1 | 2>(1);
  const [result, setResult] = useState("");
  const [copied, setCopied] = useState(false);
  const [showPromptFallback, setShowPromptFallback] = useState(false);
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

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      setShowPromptFallback(false);
      setError("");
      window.setTimeout(() => setCopied(false), 4000);
    } catch {
      // Pano erişimi engelliyse istemi görünür kılıp elle kopyalanabilir bırakırız.
      setShowPromptFallback(true);
      setError(text.copyFailed);
    }
  }

  async function submit() {
    if (!result.trim() || pending) return;
    setPending(true);
    setError("");
    try {
      await onImport(result);
      // Başarılıysa ebeveyn pencereyi kapatır; burada ek iş yok.
    } catch (importError) {
      setError(locale === "tr" && importError instanceof Error ? importError.message : text.importFailed);
      setPending(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="variant-dialog"
      aria-labelledby="ai-import-title"
      aria-describedby="ai-import-step-body"
      onCancel={(event) => {
        if (pending) event.preventDefault();
        else onClose();
      }}
    >
      <div className="variant-dialog-form">
        <div className="variant-dialog-heading">
          <div>
            <span>{text.eyebrow}</span>
            <h2 id="ai-import-title">{text.title}</h2>
          </div>
          <button type="button" className="icon-button" aria-label={text.close} onClick={onClose} disabled={pending}>
            ×
          </button>
        </div>

        <ol className="ai-stepper">
          <li className={step === 1 ? "active" : "done"}>
            <b>{step === 1 ? "1" : "✓"}</b>
            {text.stepLabel1}
          </li>
          <li className={step === 2 ? "active" : ""}>
            <b>2</b>
            {text.stepLabel2}
          </li>
        </ol>

        {step === 1 ? (
          <div className="ai-step">
            <p className="ai-step-body" id="ai-import-step-body">{text.step1Body}</p>
            <div className="ai-copy-row">
              <button type="button" className="primary-button ai-copy-button" onClick={() => void copyPrompt()}>
                {copied ? text.copied : text.copyPrompt}
              </button>
              <a className="small-button" href="https://chatgpt.com/" target="_blank" rel="noreferrer noopener">
                {text.openChatGpt} ↗
              </a>
              <a className="small-button" href="https://claude.ai/" target="_blank" rel="noreferrer noopener">
                {text.openClaude} ↗
              </a>
            </div>
            {showPromptFallback && (
              <label className="field">
                <span>{text.promptFallback}</span>
                <textarea
                  className="ai-result-input"
                  rows={8}
                  readOnly
                  value={prompt}
                  onFocus={(event) => event.currentTarget.select()}
                />
              </label>
            )}
            {copied && <p className="ai-step-ok">{text.copyHintAfter}</p>}
            {error && <p className="variant-dialog-error" role="alert">{error}</p>}
            <p className="variant-dialog-note">{text.privacy}</p>
            <div className="variant-dialog-actions">
              <button type="button" className="secondary-button" onClick={onClose}>
                {text.cancel}
              </button>
              <button type="button" className="primary-button" onClick={() => setStep(2)}>
                {text.next}
              </button>
            </div>
          </div>
        ) : (
          <div className="ai-step">
            <p className="ai-step-body" id="ai-import-step-body">{text.step2Body}</p>
            <label className="field">
              <textarea
                className="ai-result-input"
                rows={9}
                placeholder={text.resultPlaceholder}
                value={result}
                onChange={(event) => setResult(event.target.value)}
                autoFocus
              />
            </label>
            {error && <p className="variant-dialog-error" role="alert">{error}</p>}
            <p className="variant-dialog-note">{text.privacy}</p>
            <div className="variant-dialog-actions">
              <button type="button" className="secondary-button" onClick={() => setStep(1)} disabled={pending}>
                {text.back}
              </button>
              <button type="button" className="primary-button" onClick={() => void submit()} disabled={!result.trim() || pending}>
                {pending ? text.importing : text.import}
              </button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}

const aiImportText = {
  tr: {
    eyebrow: "Yapay zekâ ile içe aktarma",
    title: "Hazır CV’ni içe aktar",
    close: "Pencereyi kapat",
    stepLabel1: "Kopyala ve araca git",
    stepLabel2: "Cevabı yapıştır",
    step1Body:
      "Sitede bir yapay zekâ çalışmaz. Aşağıdaki hazır metni kopyala, kendi kullandığın araca (ChatGPT, Claude…) yapıştır ve CV’ni metin olarak ekle ya da PDF/Word dosyası olarak yükle. Ne yapması gerektiği metnin içinde yazıyor.",
    copyPrompt: "Metni kopyala",
    copied: "Kopyalandı ✓",
    copyHintAfter: "Metin panoya kopyalandı. Şimdi bir aracı açıp yapıştır; cevabı aldığında “Devam” de.",
    openChatGpt: "ChatGPT’yi aç",
    openClaude: "Claude’u aç",
    next: "Cevabı aldım, devam",
    step2Body: "Aracın verdiği cevabın tamamını kopyalayıp buraya yapıştır; gerisini biz hallederiz.",
    resultPlaceholder: "Aracın verdiği cevabı buraya yapıştır…",
    back: "← Geri",
    privacy: "İşlem tarayıcında yapılır; CV’n sunucularımıza gönderilmez. Metni yapıştırdığın aracın kendi gizlilik koşulları geçerlidir.",
    cancel: "Vazgeç",
    import: "İçe aktar",
    importing: "İçe aktarılıyor…",
    importFailed: "İçe aktarılamadı. Aracın verdiği cevabın tamamını yapıştırdığından emin ol.",
    copyFailed: "Panoya kopyalanamadı. Aşağıdaki metni seçip elle kopyalayabilirsin.",
    promptFallback: "Kopyalanacak metin",
  },
  en: {
    eyebrow: "AI-assisted import",
    title: "Import your existing resume",
    close: "Close dialog",
    stepLabel1: "Copy and open a tool",
    stepLabel2: "Paste the answer",
    step1Body:
      "No AI runs on this site. Copy the ready-made text below, paste it into a tool you already use (ChatGPT, Claude…), then add your CV as text or upload it as a PDF/Word file. What it should do is written inside the text.",
    copyPrompt: "Copy text",
    copied: "Copied ✓",
    copyHintAfter: "The text is on your clipboard. Open a tool, paste it, and hit “Continue” once you have the answer.",
    openChatGpt: "Open ChatGPT",
    openClaude: "Open Claude",
    next: "I have the answer, continue",
    step2Body: "Copy the tool's full answer and paste it here; we'll take care of the rest.",
    resultPlaceholder: "Paste the tool's answer here…",
    back: "← Back",
    privacy: "This runs in your browser; your CV is not sent to our servers. The privacy terms of the tool you paste into still apply.",
    cancel: "Cancel",
    import: "Import",
    importing: "Importing…",
    importFailed: "Could not import. Make sure you pasted the tool's full answer.",
    copyFailed: "Could not copy to the clipboard. Select and copy the text below manually.",
    promptFallback: "Text to copy",
  },
} satisfies Record<Locale, Record<string, string>>;
