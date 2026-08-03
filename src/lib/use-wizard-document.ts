"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getDocument, saveDocument } from "@/lib/db";
import { startWizard } from "@/lib/wizard";
import type { ResumeDocument } from "@/types/resume";

export type WizardSaveState = "loading" | "missing" | "saved" | "saving" | "error";

const AUTOSAVE_DELAY = 250;

export function useWizardDocument(id: string) {
  const [document, setDocument] = useState<ResumeDocument | null>(null);
  const [saveState, setSaveState] = useState<WizardSaveState>("loading");
  const documentRef = useRef<ResumeDocument | null>(null);
  const timerRef = useRef<number | null>(null);
  const queueRef = useRef<Promise<unknown>>(Promise.resolve());
  const mountedRef = useRef(true);

  const persist = useCallback((next: ResumeDocument) => {
    if (mountedRef.current) setSaveState("saving");
    const request = queueRef.current
      .catch(() => undefined)
      .then(() => saveDocument(next));
    queueRef.current = request;

    return request.then(
      (saved) => {
        if (mountedRef.current && documentRef.current === next) setSaveState("saved");
        return saved;
      },
      (error: unknown) => {
        if (mountedRef.current) setSaveState("error");
        throw error;
      },
    );
  }, []);

  const schedule = useCallback((next: ResumeDocument) => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setSaveState("saving");
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      void persist(next).catch(() => undefined);
    }, AUTOSAVE_DELAY);
  }, [persist]);

  const update = useCallback((updater: (current: ResumeDocument) => ResumeDocument) => {
    const current = documentRef.current;
    if (!current) return null;
    const next = updater(current);
    documentRef.current = next;
    setDocument(next);
    schedule(next);
    return next;
  }, [schedule]);

  const flush = useCallback(async (updater?: (current: ResumeDocument) => ResumeDocument) => {
    const current = documentRef.current;
    if (!current) return null;
    const next = updater ? updater(current) : current;
    if (next !== current) {
      documentRef.current = next;
      setDocument(next);
    }
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    return persist(next);
  }, [persist]);

  useEffect(() => {
    mountedRef.current = true;
    let cancelled = false;
    void getDocument(id).then(async (result) => {
      if (cancelled) return;
      if (!result) {
        setSaveState("missing");
        return;
      }
      const started = startWizard(result);
      documentRef.current = started;
      setDocument(started);
      setSaveState("saved");
      if (!result.wizard) await persist(started);
    }).catch(() => {
      if (!cancelled) setSaveState("error");
    });
    return () => {
      cancelled = true;
      mountedRef.current = false;
    };
  }, [id, persist]);

  useEffect(() => {
    const saveWhenHidden = () => {
      if (window.document.visibilityState === "hidden") void flush().catch(() => undefined);
    };
    window.document.addEventListener("visibilitychange", saveWhenHidden);
    return () => window.document.removeEventListener("visibilitychange", saveWhenHidden);
  }, [flush]);

  return { document, saveState, update, flush };
}

