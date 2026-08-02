"use client";

import { useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { FONTS } from "@/lib/fonts";
import {
  buildAtoms,
  splitAtomsAtMeasuredLines,
  splittableAtomText,
  type AtomLineSplit,
} from "@/lib/layout/atoms";
import { paginate } from "@/lib/layout/paginate";
import { pageGeometry, pxToPt } from "@/lib/layout/units";
import { extractSplittableTextLines } from "@/lib/pdf/line-boxes";
import type { ResumeDocument } from "@/types/resume";

/**
 * Yerleşim iki adımda üretilir:
 *  1. Atomlar, sayfa genişliğiyle birebir aynı ölçülerdeki gizli bir katmanda render
 *     edilir ve gerçek yükseklikleri okunur (satır kırma tarayıcıya bırakılır).
 *  2. Ölçüler saf `paginate` fonksiyonuna verilir ve sayfalara bölünür.
 *
 * Yazarken önizlemenin girişleri yavaşlatmaması için ölçüm, `useDeferredValue` ile
 * ertelenmiş belge üzerinden yapılır: tuş vuruşları hiçbir zaman ölçüm turunu beklemez.
 */
export function useResumeLayout(document: ResumeDocument) {
  const deferredDocument = useDeferredValue(document);
  const sourceMeasureRef = useRef<HTMLDivElement | null>(null);
  const measureRef = useRef<HTMLDivElement | null>(null);
  const [heights, setHeights] = useState<ReadonlyMap<string, number>>(() => new Map());
  const [lineSplits, setLineSplits] = useState<ReadonlyMap<string, AtomLineSplit>>(() => new Map());

  const sourceAtoms = useMemo(() => buildAtoms(deferredDocument), [deferredDocument]);
  const sourceMeasureAtoms = useMemo(
    () => sourceAtoms.filter((atom) => splittableAtomText(atom) !== null),
    [sourceAtoms],
  );
  const sourceAtomsById = useMemo(() => new Map(sourceAtoms.map((atom) => [atom.id, atom])), [sourceAtoms]);
  const atoms = useMemo(
    () => splitAtomsAtMeasuredLines(sourceAtoms, lineSplits),
    [lineSplits, sourceAtoms],
  );
  const geometry = useMemo(() => pageGeometry(deferredDocument.page), [deferredDocument.page]);

  const analyzeLines = useCallback(() => {
    const container = sourceMeasureRef.current;
    if (!container) return;
    const next = new Map<string, AtomLineSplit>();
    for (const node of container.querySelectorAll<HTMLElement>("[data-atom-id]")) {
      const id = node.dataset.atomId;
      const atom = id ? sourceAtomsById.get(id) : null;
      if (!id || !atom) continue;
      const sourceText = splittableAtomText(atom);
      if (sourceText === null) continue;
      const lines = extractSplittableTextLines(node);
      if (lines.length > 1 && lines.join("") === sourceText) next.set(id, { sourceText, lines });
    }
    setLineSplits((current) => (sameLineSplits(current, next) ? current : next));
  }, [sourceAtomsById]);

  const measure = useCallback(() => {
    const container = measureRef.current;
    if (!container) return;
    // Tüm okumalar tek turda yapılır; araya yazma girmediği için layout thrash oluşmaz.
    const nodes = container.querySelectorAll<HTMLElement>("[data-atom-id]");
    const next = new Map<string, number>();
    for (const node of nodes) {
      const id = node.dataset.atomId;
      if (id) next.set(id, pxToPt(node.getBoundingClientRect().height));
    }
    setHeights((current) => (sameHeights(current, next) ? current : next));
  }, []);

  useLayoutEffect(() => {
    analyzeLines();
  }, [analyzeLines, deferredDocument.theme, geometry.mainWidth, geometry.sideWidth, geometry.contentWidth]);

  useLayoutEffect(() => {
    measure();
  }, [measure, atoms, deferredDocument.theme, geometry.mainWidth, geometry.sideWidth, geometry.contentWidth]);

  // Portre çözülmeden ölçülen başlık, görselin yerini boş bırakır ve sayfa sayısı
  // bir an yanlış görünür; kod çözme bitince yeniden ölçülür.
  useEffect(() => {
    const container = measureRef.current;
    if (!container) return;
    const pending = Array.from(container.querySelectorAll("img")).filter((image) => !image.complete);
    if (pending.length === 0) return;

    let cancelled = false;
    void Promise.all(pending.map((image) => image.decode().catch(() => undefined))).then(() => {
      if (!cancelled) measure();
    });
    return () => {
      cancelled = true;
    };
  }, [measure, deferredDocument.header.photo?.dataUrl, deferredDocument.header.photo?.size]);

  // Font yüklenmeden yapılan ölçüm yedek fontun metriklerini yansıtır; yükleme
  // bitince bir tur daha ölçmek gerekir.
  useEffect(() => {
    let cancelled = false;
    const family = FONTS[deferredDocument.theme.fontId].cssFamily;
    const size = `${deferredDocument.theme.baseFontSize}pt`;
    void Promise.all([
      window.document.fonts.load(`400 ${size} '${family}'`),
      window.document.fonts.load(`700 ${size} '${family}'`),
      window.document.fonts.load(`italic 400 ${size} '${family}'`),
    ])
      .then(() => window.document.fonts.ready)
      .then(() => {
        if (!cancelled) {
          analyzeLines();
          measure();
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [analyzeLines, deferredDocument.theme.fontId, deferredDocument.theme.baseFontSize, measure]);

  const layout = useMemo(
    () =>
      paginate({
        atoms,
        heights,
        contentHeight: geometry.contentHeight,
        columns: deferredDocument.page.columns,
      }),
    [atoms, heights, geometry.contentHeight, deferredDocument.page.columns],
  );

  return {
    /** Ölçüm ve sayfa katmanının ortak kaynağı; girişten bir kare geride olabilir. */
    document: deferredDocument,
    sourceMeasureAtoms,
    atoms,
    geometry,
    layout,
    sourceMeasureRef,
    measureRef,
    /** Önizleme, girişin gerisindeyse arayüz bunu belirtebilir. */
    stale: deferredDocument !== document,
  };
}

function sameLineSplits(a: ReadonlyMap<string, AtomLineSplit>, b: ReadonlyMap<string, AtomLineSplit>) {
  if (a.size !== b.size) return false;
  for (const [key, value] of b) {
    const current = a.get(key);
    if (
      !current ||
      current.sourceText !== value.sourceText ||
      current.lines.length !== value.lines.length ||
      current.lines.some((line, index) => line !== value.lines[index])
    ) {
      return false;
    }
  }
  return true;
}

function sameHeights(a: ReadonlyMap<string, number>, b: ReadonlyMap<string, number>) {
  if (a.size !== b.size) return false;
  for (const [key, value] of b) {
    const current = a.get(key);
    // Alt piksel dalgalanmaları yeni bir sayfalama turunu tetiklememeli.
    if (current === undefined || Math.abs(current - value) > 0.05) return false;
  }
  return true;
}
