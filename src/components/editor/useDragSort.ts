"use client";

import { useCallback, useEffect, useId, useRef, useState, type DragEvent, type PointerEvent } from "react";

type PointerSession = {
  pointerId: number;
  from: number;
  over: number;
  clientX: number;
  clientY: number;
  scrollParent: HTMLElement | null;
  animationFrame: number | null;
};

const EDGE_ZONE = 56;
const MAX_SCROLL_STEP = 14;

/** HTML5 fare sürüklemesini ve Pointer Events tabanlı dokunmatik sürüklemeyi birleştirir. */
export function useDragSort(onMove: (from: number, to: number) => void) {
  const listId = useId();
  const pointerSessionRef = useRef<PointerSession | null>(null);
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  const reset = useCallback(() => {
    const session = pointerSessionRef.current;
    if (session?.animationFrame !== null && session?.animationFrame !== undefined) {
      cancelAnimationFrame(session.animationFrame);
    }
    pointerSessionRef.current = null;
    setDraggingIndex(null);
    setOverIndex(null);
  }, []);

  useEffect(
    () => () => {
      const frame = pointerSessionRef.current?.animationFrame;
      if (frame !== null && frame !== undefined) cancelAnimationFrame(frame);
    },
    [],
  );

  const updatePointerTarget = useCallback(
    (clientX: number, clientY: number) => {
      const target = document
        .elementFromPoint(clientX, clientY)
        ?.closest<HTMLElement>(`[data-sort-list="${CSS.escape(listId)}"]`);
      if (!target) return;
      const index = Number(target.dataset.sortIndex);
      if (!Number.isInteger(index)) return;
      const session = pointerSessionRef.current;
      if (session) session.over = index;
      setOverIndex((current) => (current === index ? current : index));
    },
    [listId],
  );

  const startAutoScroll = useCallback(
    (session: PointerSession) => {
      const tick = () => {
        const current = pointerSessionRef.current;
        if (!current || current.pointerId !== session.pointerId) return;
        const bounds = current.scrollParent?.getBoundingClientRect() ?? {
          top: 0,
          bottom: window.innerHeight,
        };
        const delta = edgeScrollDelta(current.clientY, bounds.top, bounds.bottom);
        if (delta !== 0) {
          if (current.scrollParent) current.scrollParent.scrollBy({ top: delta });
          else window.scrollBy({ top: delta });
          updatePointerTarget(current.clientX, current.clientY);
        }
        current.animationFrame = requestAnimationFrame(tick);
      };
      session.animationFrame = requestAnimationFrame(tick);
    },
    [updatePointerTarget],
  );

  const itemProps = useCallback(
    (index: number) => ({
      "data-sort-index": index,
      "data-sort-list": listId,
      onDragOver: (event: DragEvent) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        if (overIndex !== index) setOverIndex(index);
      },
      onDrop: (event: DragEvent) => {
        event.preventDefault();
        const from = draggingIndex ?? Number(event.dataTransfer.getData("text/plain"));
        if (Number.isInteger(from) && from !== index) onMove(from, index);
        reset();
      },
      "data-dragging": draggingIndex === index || undefined,
      "data-drop-target": overIndex === index && draggingIndex !== index ? true : undefined,
    }),
    [draggingIndex, listId, onMove, overIndex, reset],
  );

  const handleProps = useCallback(
    (index: number) => ({
      draggable: true,
      onDragStart: (event: DragEvent<HTMLSpanElement>) => {
        setDraggingIndex(index);
        setOverIndex(index);
        event.dataTransfer.effectAllowed = "move";
        // Firefox sürüklemeyi başlatmak için veri bekler.
        event.dataTransfer.setData("text/plain", String(index));
      },
      onDragEnd: reset,
      onPointerDown: (event: PointerEvent<HTMLSpanElement>) => {
        if (event.pointerType === "mouse" || !event.isPrimary || event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        const session: PointerSession = {
          pointerId: event.pointerId,
          from: index,
          over: index,
          clientX: event.clientX,
          clientY: event.clientY,
          scrollParent: findScrollParent(event.currentTarget),
          animationFrame: null,
        };
        pointerSessionRef.current = session;
        setDraggingIndex(index);
        setOverIndex(index);
        startAutoScroll(session);
      },
      onPointerMove: (event: PointerEvent<HTMLSpanElement>) => {
        const session = pointerSessionRef.current;
        if (!session || session.pointerId !== event.pointerId) return;
        session.clientX = event.clientX;
        session.clientY = event.clientY;
        updatePointerTarget(event.clientX, event.clientY);
      },
      onPointerUp: (event: PointerEvent<HTMLSpanElement>) => {
        const session = pointerSessionRef.current;
        if (!session || session.pointerId !== event.pointerId) return;
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId);
        }
        if (session.from !== session.over) onMove(session.from, session.over);
        reset();
      },
      onPointerCancel: reset,
    }),
    [onMove, reset, startAutoScroll, updatePointerTarget],
  );

  return { itemProps, handleProps, draggingIndex };
}

export function edgeScrollDelta(pointerY: number, top: number, bottom: number) {
  if (pointerY < top + EDGE_ZONE) {
    return -Math.ceil(MAX_SCROLL_STEP * Math.min(1, (top + EDGE_ZONE - pointerY) / EDGE_ZONE));
  }
  if (pointerY > bottom - EDGE_ZONE) {
    return Math.ceil(MAX_SCROLL_STEP * Math.min(1, (pointerY - (bottom - EDGE_ZONE)) / EDGE_ZONE));
  }
  return 0;
}

function findScrollParent(element: HTMLElement) {
  let current = element.parentElement;
  while (current) {
    const overflowY = window.getComputedStyle(current).overflowY;
    if (/(auto|scroll)/.test(overflowY) && current.scrollHeight > current.clientHeight) return current;
    current = current.parentElement;
  }
  return null;
}
