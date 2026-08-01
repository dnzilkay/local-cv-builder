"use client";

import { memo, type CSSProperties, type RefObject } from "react";
import { AtomView, themeVariables } from "@/components/preview/AtomView";
import type { LayoutAtom } from "@/lib/layout/atoms";
import type { PaginationResult } from "@/lib/layout/paginate";
import { columnOffset, ptToPx, sidebarBandRect, type PageGeometry } from "@/lib/layout/units";
import type { ColumnSlot, ResumeDocument } from "@/types/resume";

const px = (pt: number) => `${ptToPx(pt)}px`;

/** Sütun genişliğini pt cinsinden verir; ölçüm ve sayfa katmanı aynı fonksiyonu kullanır. */
function columnWidth(slot: ColumnSlot, geometry: PageGeometry, columns: 1 | 2) {
  if (columns === 1 || slot === "full") return geometry.contentWidth;
  return slot === "side" ? geometry.sideWidth : geometry.mainWidth;
}


/** Bloğa özel yazı boyutu, atomun kendi kapsayıcısında değişken olarak uygulanır. */
function atomStyle(atom: LayoutAtom): CSSProperties {
  return {
    ["--cv-size" as string]: `${atom.fontSize}pt`,
    ["--cv-heading-size" as string]: `${atom.headingSize}pt`,
  };
}

const MeasuredAtom = memo(function MeasuredAtom({
  atom,
  document,
}: {
  atom: LayoutAtom;
  document: ResumeDocument;
}) {
  return (
    <div data-atom-id={atom.id} style={atomStyle(atom)}>
      <AtomView render={atom.render} document={document} />
    </div>
  );
});

/**
 * Ekran dışındaki ölçüm katmanı. Sayfadaki gerçek sütun genişlikleriyle render eder,
 * böylece satır kırma ve dolayısıyla yükseklikler birebir aynı çıkar.
 */
export function MeasureLayer({
  atoms,
  document,
  geometry,
  containerRef,
}: {
  atoms: LayoutAtom[];
  document: ResumeDocument;
  geometry: PageGeometry;
  containerRef: RefObject<HTMLDivElement | null>;
}) {
  const slots: ColumnSlot[] = document.page.columns === 2 ? ["full", "main", "side"] : ["full"];
  return (
    <div ref={containerRef} aria-hidden="true" className="cv-measure-layer" style={themeVariables(document)}>
      {slots.map((slot) => {
        const slotAtoms = atoms.filter((atom) => atom.column === slot);
        if (slotAtoms.length === 0) return null;
        return (
          <div
            key={slot}
            className="cv-surface"
            style={{ width: px(columnWidth(slot, geometry, document.page.columns)) }}
          >
            {slotAtoms.map((atom) => (
              <MeasuredAtom key={atom.id} atom={atom} document={document} />
            ))}
          </div>
        );
      })}
    </div>
  );
}

export function ResumePreview({
  document,
  geometry,
  layout,
  zoom,
  activeBlockId,
  onSelectBlock,
}: {
  document: ResumeDocument;
  geometry: PageGeometry;
  layout: PaginationResult;
  zoom: number;
  activeBlockId?: string | null;
  onSelectBlock?: (blockId: string) => void;
}) {
  const columns = document.page.columns;
  const band =
    columns === 2 && document.theme.sidebarBackground
      ? sidebarBandRect(geometry, document.theme.sidebarSide)
      : null;

  return (
    <div className="cv-pages" style={{ ...themeVariables(document), ["--cv-zoom" as string]: zoom }}>
      {layout.pages.map((page) => (
        <div
          key={page.index}
          className="cv-page"
          style={{
            width: px(geometry.width),
            height: px(geometry.height),
            paddingTop: px(geometry.margins.top),
            paddingRight: px(geometry.margins.right),
            paddingBottom: px(geometry.margins.bottom),
            paddingLeft: px(geometry.margins.left),
          }}
        >
          {band && (
            <div
              className="cv-sidebar-band"
              style={{ left: px(band.x), width: px(band.width) }}
              aria-hidden="true"
            />
          )}
          <div className="cv-page-body">
            {page.columns.map((column) => {
              const width = columnWidth(column.slot, geometry, columns);
              const left = columnOffset(column.slot, geometry, columns, document.theme.sidebarSide);
              return (
                <div
                  key={column.slot}
                  className="cv-column"
                  style={{ left: px(left), width: px(width) }}
                >
                  {column.atoms.map((placed) => (
                    <div
                      key={placed.atom.id}
                      className="cv-placed"
                      data-active={placed.atom.blockId === activeBlockId}
                      data-block-id={placed.atom.blockId}
                      style={{ ...atomStyle(placed.atom), top: px(placed.y), height: px(placed.height) }}
                      onClick={onSelectBlock ? () => onSelectBlock(placed.atom.blockId) : undefined}
                    >
                      <AtomView render={placed.atom.render} document={document} />
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
          <span className="cv-page-number">{page.index + 1}</span>
        </div>
      ))}
    </div>
  );
}
