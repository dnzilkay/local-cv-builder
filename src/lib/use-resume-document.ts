"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef } from "react";
import { moveItem } from "@/lib/blocks";
import { getDocument, saveDocument } from "@/lib/db";
import type { ResumeBlock, ResumeDocument } from "@/types/resume";

export type SaveState = "loading" | "missing" | "saved" | "saving" | "error";

const HISTORY_LIMIT = 60;
const AUTOSAVE_DELAY = 600;
const HISTORY_COALESCE_DELAY = 900;

type State = {
  past: ResumeDocument[];
  present: ResumeDocument | null;
  future: ResumeDocument[];
  saveState: SaveState;
  lastEditPath: string | null;
  lastEditAt: number;
};

type Action =
  | { type: "loaded"; document: ResumeDocument | null }
  | { type: "edit"; updater: (current: ResumeDocument) => ResumeDocument; history: boolean; at: number }
  | { type: "undo" }
  | { type: "redo" }
  | { type: "saveState"; value: SaveState };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "loaded":
      return action.document
        ? {
            past: [],
            present: action.document,
            future: [],
            saveState: "saved",
            lastEditPath: null,
            lastEditAt: 0,
          }
        : { ...state, saveState: "missing" };

    case "edit": {
      if (!state.present) return state;
      const next = action.updater(state.present);
      if (next === state.present) return state;
      const editPath = action.history ? singlePrimitiveChangePath(state.present, next) : null;
      const coalesces = Boolean(
        editPath &&
          editPath === state.lastEditPath &&
          action.at - state.lastEditAt <= HISTORY_COALESCE_DELAY,
      );
      const recordsSnapshot = action.history && !coalesces;
      return {
        past: recordsSnapshot ? [...state.past, state.present].slice(-HISTORY_LIMIT) : state.past,
        present: next,
        future: action.history ? [] : state.future,
        saveState: "saving",
        lastEditPath: action.history ? editPath : null,
        lastEditAt: action.history ? action.at : 0,
      };
    }

    case "undo": {
      const previous = state.past[state.past.length - 1];
      if (!previous || !state.present) return state;
      return {
        past: state.past.slice(0, -1),
        present: previous,
        future: [state.present, ...state.future].slice(0, HISTORY_LIMIT),
        saveState: "saving",
        lastEditPath: null,
        lastEditAt: 0,
      };
    }

    case "redo": {
      const [next, ...rest] = state.future;
      if (!next || !state.present) return state;
      return {
        past: [...state.past, state.present].slice(-HISTORY_LIMIT),
        present: next,
        future: rest,
        saveState: "saving",
        lastEditPath: null,
        lastEditAt: 0,
      };
    }

    case "saveState":
      return state.saveState === action.value ? state : { ...state, saveState: action.value };
  }
}

/**
 * Belge durumu, geri alma geçmişi ve otomatik kayıt tek indirgeyicide toplanır.
 * Geçmiş sınırlı uzunluktadır; uzun oturumlarda bellek büyümesini engeller.
 */
export function useResumeDocument(id: string) {
  const [state, dispatch] = useReducer(reducer, {
    past: [],
    present: null,
    future: [],
    saveState: "loading" as SaveState,
    lastEditPath: null,
    lastEditAt: 0,
  });
  const loaded = useRef(false);

  useEffect(() => {
    let cancelled = false;
    void getDocument(id).then((result) => {
      if (cancelled) return;
      loaded.current = Boolean(result);
      dispatch({ type: "loaded", document: result });
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const present = state.present;
  useEffect(() => {
    if (!present || !loaded.current) return;
    const timer = window.setTimeout(() => {
      void saveDocument(present)
        .then(() => dispatch({ type: "saveState", value: "saved" }))
        .catch(() => dispatch({ type: "saveState", value: "error" }));
    }, AUTOSAVE_DELAY);
    return () => window.clearTimeout(timer);
  }, [present]);

  const update = useCallback(
    (updater: (current: ResumeDocument) => ResumeDocument, options: { history?: boolean } = {}) => {
      dispatch({ type: "edit", updater, history: options.history !== false, at: Date.now() });
    },
    [],
  );

  const undo = useCallback(() => dispatch({ type: "undo" }), []);
  const redo = useCallback(() => dispatch({ type: "redo" }), []);

  const actions = useMemo(
    () => ({
      updateBlock: (blockId: string, updater: (block: ResumeBlock) => ResumeBlock) =>
        update((current) => ({
          ...current,
          blocks: current.blocks.map((block) => (block.id === blockId ? updater(block) : block)),
        })),
      moveBlock: (from: number, to: number) =>
        update((current) => ({ ...current, blocks: moveItem(current.blocks, from, to) })),
      addBlock: (block: ResumeBlock, index?: number) =>
        update((current) => {
          const blocks = [...current.blocks];
          blocks.splice(index ?? blocks.length, 0, block);
          return { ...current, blocks };
        }),
      removeBlock: (blockId: string) =>
        update((current) => ({
          ...current,
          blocks: current.blocks.filter((block) => block.id !== blockId),
        })),
    }),
    [update],
  );

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const modifier = event.metaKey || event.ctrlKey;
      if (!modifier || event.key.toLowerCase() !== "z") return;
      event.preventDefault();
      if (event.shiftKey) redo();
      else undo();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [redo, undo]);

  return {
    document: state.present,
    saveState: state.saveState,
    update,
    ...actions,
    undo,
    redo,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
  };
}

/**
 * Aynı metin alanında yazma veya aynı kaydırıcıyı sürükleme gibi ardışık değişiklikleri
 * saptar. Birden fazla yaprak değiştiğinde (şablon, taşıma, silme vb.) `null` döner ve
 * işlem kendi geri alma adımını korur.
 */
function singlePrimitiveChangePath(previous: unknown, next: unknown) {
  let found: string | null = null;
  let multiple = false;

  function visit(before: unknown, after: unknown, path: string[]) {
    if (multiple || Object.is(before, after)) return;

    const beforeObject = before !== null && typeof before === "object";
    const afterObject = after !== null && typeof after === "object";
    if (!beforeObject || !afterObject) {
      const currentPath = path.join(".");
      if (found && found !== currentPath) multiple = true;
      else found = currentPath;
      return;
    }

    if (Array.isArray(before) || Array.isArray(after)) {
      if (!Array.isArray(before) || !Array.isArray(after) || before.length !== after.length) {
        multiple = true;
        return;
      }
      for (let index = 0; index < before.length; index += 1) {
        visit(before[index], after[index], [...path, String(index)]);
      }
      return;
    }

    const beforeRecord = before as Record<string, unknown>;
    const afterRecord = after as Record<string, unknown>;
    const keys = new Set([...Object.keys(beforeRecord), ...Object.keys(afterRecord)]);
    for (const key of keys) visit(beforeRecord[key], afterRecord[key], [...path, key]);
  }

  visit(previous, next, []);
  return multiple ? null : found;
}
