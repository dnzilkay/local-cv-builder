"use client";

import { memo, useMemo, type CSSProperties, type RefObject } from "react";
import {
  AtomView,
  themeVariables,
  type AtomViewDocument,
} from "@/components/preview/AtomView";
import { sameLayoutAtom, type LayoutAtom } from "@/lib/layout/atoms";
import { fullWidthFlowHeight, fullWidthHeaderHeight, type PaginationResult } from "@/lib/layout/paginate";
import {
  columnOffset,
  headerBandHeight,
  ptToPx,
  sidebarBandRect,
  sidebarTop,
  type PageGeometry,
} from "@/lib/layout/units";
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
  document: AtomViewDocument;
}) {
  return (
    <div data-atom-id={atom.id} style={atomStyle(atom)}>
      <AtomView render={atom.render} document={document} />
    </div>
  );
}, sameMeasuredAtom);

function sameMeasuredAtom(
  previous: { atom: LayoutAtom; document: AtomViewDocument },
  next: { atom: LayoutAtom; document: AtomViewDocument },
) {
  if (!sameLayoutAtom(previous.atom, next.atom)) return false;
  if (previous.document === next.document) return true;

  const before = previous.document;
  const after = next.document;
  switch (next.atom.render.type) {
    case "portrait":
      return before.header === after.header && before.page.columns === after.page.columns;
    case "contacts":
      return (
        before.header === after.header &&
        before.theme.contactLayout === after.theme.contactLayout &&
        before.theme.contactIconsColored === after.theme.contactIconsColored
      );
    case "header":
      return (
        before.title === after.title &&
        before.locale === after.locale &&
        before.header === after.header &&
        before.page.columns === after.page.columns &&
        before.theme.nameCase === after.theme.nameCase &&
        before.theme.headerBand === after.theme.headerBand &&
        before.theme.accent === after.theme.accent &&
        before.theme.headerColored === after.theme.headerColored &&
        before.theme.headlineScale === after.theme.headlineScale &&
        before.theme.contactLayout === after.theme.contactLayout
      );
    case "blockHeading":
      return (
        before.locale === after.locale &&
        before.theme.headingStyle === after.theme.headingStyle &&
        before.theme.headingBackground === after.theme.headingBackground &&
        before.theme.headingAccentBar === after.theme.headingAccentBar
      );
    case "timelineHead":
      return (
        before.theme.dateAlign === after.theme.dateAlign &&
        before.theme.timelineLocationAlign === after.theme.timelineLocationAlign &&
        before.theme.timelineMarker === after.theme.timelineMarker &&
        before.theme.entryOrder === after.theme.entryOrder &&
        before.theme.organizationColored === after.theme.organizationColored &&
        before.theme.organizationItalic === after.theme.organizationItalic
      );
    case "timelineBullet":
      return (
        before.theme.bulletChar === after.theme.bulletChar &&
        before.theme.timelineMarker === after.theme.timelineMarker &&
        before.theme.dateAlign === after.theme.dateAlign
      );
    case "bullet":
      return before.theme.bulletChar === after.theme.bulletChar;
    case "achievementRow":
      return before.theme.accent === after.theme.accent;
    case "tagGroup":
      return before.theme.tagStyle === after.theme.tagStyle;
    case "pair":
    case "pairRow":
      return before.theme.pairStyle === after.theme.pairStyle;
    case "paragraph":
      return true;
  }
}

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
  // Metin yazılırken tam belge nesnesi değişir; atom görünümünün kullandığı bu
  // dört referans ise aynı kalır. Böylece değişmeyen ölçüm atomları memo'dan çıkar.
  const atomDocument = useMemo<AtomViewDocument>(
    () => ({
      title: document.title,
      locale: document.locale,
      header: document.header,
      theme: document.theme,
      page: document.page,
    }),
    [document.header, document.locale, document.page, document.theme, document.title],
  );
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
            // PDF metin rengi bu katmandan okunur; yan sütun işareti burada da
            // bulunmazsa koyu şeritteki metin siyah olarak gömülür.
            data-slot={slot}
            style={{ width: px(columnWidth(slot, geometry, document.page.columns)) }}
          >
            {slotAtoms.map((atom) => (
              <MeasuredAtom key={atom.id} atom={atom} document={atomDocument} />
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

  // Üst bant başlığın, yan şerit ise tam genişlikte akan her şeyin altından başlar.
  const headerHeight = fullWidthHeaderHeight(layout);
  const fullFlowHeight = fullWidthFlowHeight(layout);
  const bandHeight =
    document.theme.headerBand && headerHeight !== null ? headerBandHeight(geometry, headerHeight) : 0;
  const sidebarEnabled = columns === 2 && Boolean(document.theme.sidebarBackground);

  return (
    <div
      className="cv-pages"
      data-page-size={document.page.size}
      style={{ ...themeVariables(document), ["--cv-zoom" as string]: zoom }}
    >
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
          {sidebarEnabled &&
            (() => {
              const top = sidebarTop(geometry, page.index === 0 ? fullFlowHeight : null);
              const rect = sidebarBandRect(geometry, document.theme.sidebarSide, top);
              return (
                <div
                  className="cv-sidebar-band"
                  style={{
                    left: px(rect.x),
                    width: px(rect.width),
                    top: px(rect.y),
                    height: px(rect.height),
                  }}
                  aria-hidden="true"
                />
              );
            })()}
          {bandHeight > 0 && page.index === 0 && (
            <div
              className="cv-header-band"
              data-pattern={document.theme.headerPattern}
              style={{ height: px(bandHeight) }}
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
                  // Koyu yan şeritte metin rengini değiştiren kurallar bu işarete bağlı;
                  // ölçüm katmanı ile sayfa katmanı aynı seçicilerle eşleşmeli.
                  data-slot={column.slot}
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
