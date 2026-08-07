"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { buildAiImportPrompt } from "@/lib/ai-import";
import type { Locale } from "@/types/resume";

/**
 * "AI ile içe aktar" penceresi. İki adımdan oluşur: (1) hazır istemi panoya
 * kopyala ve bir AI aracına yapıştır, (2) modelin döndürdüğü JSON'u yapıştırıp
 * içe aktar. AI'ı biz çağırmayız — veri tarayıcıdan çıkmaz, ücret yoktur.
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
  const [result, setResult] = useState("");
  const [copied, setCopied] = useState(false);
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
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Pano erişimi engelliyse kullanıcı metni elle seçip kopyalayabilir.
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
      aria-describedby="ai-import-description"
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
            <p id="ai-import-description">{text.description}</p>
          </div>
          <button type="button" className="icon-button" aria-label={text.close} onClick={onClose} disabled={pending}>
            ×
          </button>
        </div>

        <div className="field">
          <span>{text.step1}</span>
          <p className="field-hint">{text.step1Hint}</p>
          <div className="variant-dialog-actions" style={{ justifyContent: "flex-start" }}>
            <button type="button" className="primary-button" onClick={() => void copyPrompt()}>
              {copied ? text.copied : text.copyPrompt}
            </button>
            <a className="small-button" href="https://chatgpt.com/" target="_blank" rel="noreferrer noopener">
              {text.openChatGpt}
            </a>
            <a className="small-button" href="https://claude.ai/" target="_blank" rel="noreferrer noopener">
              {text.openClaude}
            </a>
          </div>
        </div>

        <label className="field">
          <span>{text.step2}</span>
          <p className="field-hint">{text.step2Hint}</p>
          <textarea
            rows={8}
            placeholder={text.resultPlaceholder}
            value={result}
            onChange={(event) => setResult(event.target.value)}
          />
        </label>

        <p className="variant-dialog-note">{text.privacy}</p>
        {error && <p className="variant-dialog-error" role="alert">{error}</p>}

        <div className="variant-dialog-actions">
          <button type="button" className="secondary-button" onClick={onClose} disabled={pending}>
            {text.cancel}
          </button>
          <button type="button" className="primary-button" onClick={() => void submit()} disabled={!result.trim() || pending}>
            {pending ? text.importing : text.import}
          </button>
        </div>
      </div>
    </dialog>
  );
}

const aiImportText = {
  tr: {
    eyebrow: "Yapay zekâ ile içe aktarma",
    title: "AI ile CV içe aktar",
    description: "Hazır istemi bir AI aracına yapıştır, dönen JSON'u buraya yapıştırıp içe aktar.",
    close: "Pencereyi kapat",
    step1: "1. Bu metni kopyala ve bir AI aracına yapıştır",
    step1Hint: "Kopyaladığın metni bir AI aracına (ChatGPT, Claude…) yapıştır; CV'ni metin olarak altına yapıştırabilir ya da PDF/Word dosyası olarak ekleyebilirsin. Ne yapması gerektiği metnin içinde yazıyor.",
    copyPrompt: "Metni kopyala",
    copied: "Kopyalandı ✓",
    openChatGpt: "ChatGPT'yi aç",
    openClaude: "Claude'u aç",
    step2: "2. AI'ın verdiği cevabı buraya geri yapıştır",
    step2Hint: "AI'ın sana verdiği yanıtı olduğu gibi kopyalayıp buraya yapıştır; gerisini biz hallederiz.",
    resultPlaceholder: "AI'ın verdiği cevabı buraya yapıştır…",
    privacy: "İşlem tarayıcında yapılır; CV'n sunucularımıza gönderilmez. Ancak metni yapıştırdığın AI aracının kendi gizlilik koşulları geçerlidir.",
    cancel: "Vazgeç",
    import: "İçe aktar",
    importing: "İçe aktarılıyor…",
    importFailed: "İçe aktarılamadı. Yalnızca JSON kısmını yapıştırdığından emin ol.",
    copyFailed: "Panoya kopyalanamadı. Metni elle seçip kopyalayabilirsin.",
  },
  en: {
    eyebrow: "AI-assisted import",
    title: "Import a resume with AI",
    description: "Paste the ready-made prompt into an AI tool, then paste the returned JSON here to import.",
    close: "Close dialog",
    step1: "1. Copy this text and paste it into an AI tool",
    step1Hint: "Paste the copied text into an AI tool (ChatGPT, Claude…); add your CV as text below it or attach it as a PDF/Word file. What it should do is written inside the text.",
    copyPrompt: "Copy text",
    copied: "Copied ✓",
    openChatGpt: "Open ChatGPT",
    openClaude: "Open Claude",
    step2: "2. Paste the AI's answer back here",
    step2Hint: "Copy the AI's answer as-is and paste it here; we'll take care of the rest.",
    resultPlaceholder: "Paste the AI's answer here…",
    privacy: "This runs in your browser; your CV is not sent to our servers. The privacy terms of the AI tool you paste into still apply.",
    cancel: "Cancel",
    import: "Import",
    importing: "Importing…",
    importFailed: "Could not import. Make sure you pasted only the JSON part.",
    copyFailed: "Could not copy to clipboard. You can select and copy the text manually.",
  },
} satisfies Record<Locale, Record<string, string>>;
