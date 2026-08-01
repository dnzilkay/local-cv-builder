"use client";

import { useCallback, useState } from "react";

/**
 * Ek bağımlılık olmadan, HTML5 sürükle-bırak ile liste sıralama. Sürükleme yalnızca
 * bir kolaylıktır: her liste ayrıca klavyeyle çalışan taşıma düğmeleri sunar, böylece
 * sıralama fare olmadan da yapılabilir.
 */
export function useDragSort(onMove: (from: number, to: number) => void) {
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  const reset = useCallback(() => {
    setDraggingIndex(null);
    setOverIndex(null);
  }, []);

  const itemProps = useCallback(
    (index: number) => ({
      draggable: true,
      onDragStart: (event: React.DragEvent) => {
        setDraggingIndex(index);
        event.dataTransfer.effectAllowed = "move";
        // Firefox sürüklemeyi başlatmak için veri bekler.
        event.dataTransfer.setData("text/plain", String(index));
      },
      onDragOver: (event: React.DragEvent) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        if (overIndex !== index) setOverIndex(index);
      },
      onDrop: (event: React.DragEvent) => {
        event.preventDefault();
        const from = draggingIndex ?? Number(event.dataTransfer.getData("text/plain"));
        if (Number.isInteger(from) && from !== index) onMove(from, index);
        reset();
      },
      onDragEnd: reset,
      "data-dragging": draggingIndex === index || undefined,
      "data-drop-target": overIndex === index && draggingIndex !== index ? true : undefined,
    }),
    [draggingIndex, onMove, overIndex, reset],
  );

  return { itemProps, draggingIndex };
}
