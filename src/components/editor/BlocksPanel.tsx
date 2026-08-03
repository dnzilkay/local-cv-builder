"use client";

import { useState } from "react";
import { BlockContentEditor } from "@/components/editor/BlockContentEditor";
import { Choice, Field, Slider, Toggle } from "@/components/editor/fields";
import { useDragSort } from "@/components/editor/useDragSort";
import { blockKindHints, blockKindLabels, convertBlockContent, createBlock } from "@/lib/blocks";
import { blockPresets } from "@/lib/i18n";
import { BLOCK_KINDS, type BlockKind, type ResumeBlock, type ResumeDocument } from "@/types/resume";

type Props = {
  document: ResumeDocument;
  mode: "list" | "detail";
  activeBlockId: string | null;
  onSelect: (blockId: string) => void;
  onBack: () => void;
  onSelectDocument: () => void;
  onSelectHeader: () => void;
  onUpdateBlock: (blockId: string, updater: (block: ResumeBlock) => ResumeBlock) => void;
  onMoveBlock: (from: number, to: number) => void;
  onAddBlock: (block: ResumeBlock, index?: number) => void;
  onRemoveBlock: (blockId: string) => void;
  /** Sayfa taşmasını başlatan blok; listede işaretlenir. */
  overflowBlockId?: string | null;
};

export function BlocksPanel({
  document,
  mode,
  activeBlockId,
  onSelect,
  onBack,
  onSelectDocument,
  onSelectHeader,
  onUpdateBlock,
  onMoveBlock,
  onAddBlock,
  onRemoveBlock,
  overflowBlockId,
}: Props) {
  const { itemProps, handleProps } = useDragSort(onMoveBlock);
  const [adding, setAdding] = useState(false);
  const twoColumns = document.page.columns === 2;
  const activeBlock = document.blocks.find((block) => block.id === activeBlockId);
  const text = blocksText[document.locale];

  if (mode === "detail" && activeBlock) {
    return (
      <div className="panel-stack">
        <BlockDetail
          block={activeBlock}
          document={document}
          onBack={onBack}
          onUpdate={(updater) => onUpdateBlock(activeBlock.id, updater)}
        />
      </div>
    );
  }

  return (
    <div className="panel-stack">
      <section className="editor-card">
        <div className="card-heading">
          <div>
            <span>01</span>
            <h2>{text.sections}</h2>
          </div>
          <small>{text.dragAndName}</small>
        </div>

        <div className="content-fixed-list">
          <button type="button" className="content-nav-row" onClick={onSelectDocument}>
            <span className="content-nav-index">00</span>
            <span>
              <strong>{text.documentAndTarget}</strong>
              <small>{[document.title, document.targetRole].filter(Boolean).join(" · ") || text.documentInfo}</small>
            </span>
            <span aria-hidden="true">›</span>
          </button>
          <button type="button" className="content-nav-row" onClick={onSelectHeader}>
            <span className="content-nav-index">01</span>
            <span>
              <strong>{text.personalAndContact}</strong>
              <small>{document.header.fullName || text.fullName} · {text.fields(document.header.fields.length)}</small>
            </span>
            <span aria-hidden="true">›</span>
          </button>
        </div>

        <div className="block-list">
          {document.blocks.map((block, index) => {
            return (
              <div
                key={block.id}
                className="block-row"
                data-hidden={!block.visible || undefined}
                data-overflow={block.id === overflowBlockId || undefined}
                {...itemProps(index)}
              >
                <span className="drag-handle" aria-hidden="true" {...handleProps(index)}>
                  ⠿
                </span>
                <button
                  type="button"
                  className="block-open"
                  onClick={() => onSelect(block.id)}
                >
                  <strong>{block.title || text.untitledSection}</strong>
                  <small>
                    {blockKindLabels[document.locale][block.content.kind]}
                    {twoColumns && ` · ${columnLabel(block.column, document.locale)}`}
                  </small>
                </button>
                <div className="block-row-actions">
                  <button
                    type="button"
                    aria-label={block.visible ? text.hideSection : text.showSection}
                    aria-pressed={!block.visible}
                    onClick={() => onUpdateBlock(block.id, (current) => ({ ...current, visible: !current.visible }))}
                  >
                    {block.visible ? "◉" : "○"}
                  </button>
                  <details className="block-menu">
                    <summary aria-label={text.sectionActions(block.title || text.untitledSection)}>•••</summary>
                    <div className="block-menu-popover">
                      <button type="button" disabled={index === 0} onClick={() => onMoveBlock(index, index - 1)}>
                        ↑ {text.moveUp}
                      </button>
                      <button type="button" disabled={index === document.blocks.length - 1} onClick={() => onMoveBlock(index, index + 1)}>
                        ↓ {text.moveDown}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onAddBlock(
                            {
                              ...structuredClone(block),
                              id: crypto.randomUUID(),
                              title: `${block.title} ${text.copySuffix}`,
                            },
                            index + 1,
                          )
                        }
                      >
                        ⧉ {text.duplicate}
                      </button>
                      <button
                        type="button"
                        className="danger-text"
                        onClick={() => {
                          onRemoveBlock(block.id);
                        }}
                      >
                        ✕ {text.delete}
                      </button>
                    </div>
                  </details>
                </div>
              </div>
            );
          })}
        </div>

        {adding ? (
          <div className="preset-grid">
            {blockPresets[document.locale].map((preset) => (
              <button
                key={preset.title}
                type="button"
                className="preset-chip"
                onClick={() => {
                  const block = createBlock(preset.kind, preset.title);
                  onAddBlock(block);
                  onSelect(block.id);
                  setAdding(false);
                }}
              >
                {preset.title}
                <small>{blockKindLabels[document.locale][preset.kind]}</small>
              </button>
            ))}
            <button
              type="button"
              className="preset-chip custom"
              onClick={() => {
                const block = createBlock("text", "");
                onAddBlock(block);
                onSelect(block.id);
                setAdding(false);
              }}
            >
              {text.blankSection}
              <small>{text.chooseTitleAndType}</small>
            </button>
          </div>
        ) : (
          <button type="button" className="secondary-button" onClick={() => setAdding(true)}>
            + {text.addSection}
          </button>
        )}
      </section>
    </div>
  );
}

function columnLabel(column: ResumeBlock["column"], locale: ResumeDocument["locale"]) {
  const text = blocksText[locale];
  return column === "side" ? text.sideColumn : column === "main" ? text.mainColumn : text.fullWidth;
}

function BlockDetail({
  block,
  document,
  onBack,
  onUpdate,
}: {
  block: ResumeBlock;
  document: ResumeDocument;
  onBack: () => void;
  onUpdate: (updater: (block: ResumeBlock) => ResumeBlock) => void;
}) {
  const [showStyle, setShowStyle] = useState(false);
  const twoColumns = document.page.columns === 2;
  const text = blocksText[document.locale];

  return (
    <section className="editor-card block-detail content-detail-card">
      <div className="detail-heading">
        <button type="button" className="detail-back" onClick={onBack}>
          ← {text.allSections}
        </button>
        <div>
          <h2>{block.title || text.untitledSection}</h2>
          <small>{blockKindHints[document.locale][block.content.kind]}</small>
        </div>
      </div>

      <div className="two-col">
        <Field
          label={text.sectionTitle}
          value={block.title}
          placeholder={text.sectionTitlePlaceholder}
          onChange={(title) => onUpdate((current) => ({ ...current, title }))}
        />
        <label className="field">
          <span>{text.contentType}</span>
          <select
            value={block.content.kind}
            onChange={(event) =>
              onUpdate((current) => ({
                ...current,
                content: convertBlockContent(current.content, event.target.value as BlockKind),
              }))
            }
          >
            {BLOCK_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {blockKindLabels[document.locale][kind]}
              </option>
            ))}
          </select>
          <small className="field-hint">{text.typeChangeHint}</small>
        </label>
      </div>

      {twoColumns && (
        <Choice
          label={text.placement}
          value={block.column}
          options={[
            { value: "full", label: text.fullWidth },
            { value: "main", label: text.mainColumn },
            { value: "side", label: text.sideColumn },
          ]}
          onChange={(column) => onUpdate((current) => ({ ...current, column }))}
        />
      )}

      <BlockContentEditor
        content={block.content}
        locale={document.locale}
        onChange={(content) => onUpdate((current) => ({ ...current, content }))}
      />

      <button type="button" className="link-button" onClick={() => setShowStyle((value) => !value)}>
        {showStyle ? text.hideSectionSettings : text.sectionSettings}
      </button>

      {showStyle && (
        <div className="two-col">
          <Slider
            label={text.fontSizeDifference}
            min={-3}
            max={6}
            step={0.5}
            value={block.style.fontSizeDelta ?? 0}
            format={(value) => `${value > 0 ? "+" : ""}${value} pt`}
            onChange={(fontSizeDelta) =>
              onUpdate((current) => ({ ...current, style: { ...current.style, fontSizeDelta } }))
            }
          />
          <Slider
            label={text.spaceAbove}
            min={0}
            max={40}
            step={1}
            value={block.style.spaceBefore ?? document.theme.sectionGap}
            format={(value) => `${value} pt`}
            onChange={(spaceBefore) =>
              onUpdate((current) => ({ ...current, style: { ...current.style, spaceBefore } }))
            }
          />
          <Slider
            label={text.itemSpacing}
            min={0}
            max={30}
            step={1}
            value={block.style.itemGap ?? document.theme.itemGap}
            format={(value) => `${value} pt`}
            onChange={(itemGap) =>
              onUpdate((current) => ({ ...current, style: { ...current.style, itemGap } }))
            }
          />
          <div className="field">
            <span>{text.other}</span>
            <Toggle
              label={text.showHeading}
              checked={block.style.headingVisible !== false}
              onChange={(headingVisible) =>
                onUpdate((current) => ({ ...current, style: { ...current.style, headingVisible } }))
              }
            />
            <Toggle
              label={text.startOnNewPage}
              checked={block.style.pageBreakBefore === true}
              onChange={(pageBreakBefore) =>
                onUpdate((current) => ({ ...current, style: { ...current.style, pageBreakBefore } }))
              }
            />
          </div>
        </div>
      )}
    </section>
  );
}

const blocksText = {
  tr: {
    sections: "Bölümler", dragAndName: "Sürükleyerek sırala · adı sen belirle", documentAndTarget: "Belge ve hedef", documentInfo: "Belge bilgileri", personalAndContact: "Kişisel bilgiler ve iletişim", fullName: "Ad soyad", fields: (count: number) => `${count} alan`, untitledSection: "Adsız bölüm", hideSection: "Bölümü gizle", showSection: "Bölümü göster", sectionActions: (title: string) => `${title} işlemleri`, moveUp: "Yukarı taşı", moveDown: "Aşağı taşı", duplicate: "Çoğalt", copySuffix: "(kopya)", delete: "Sil", blankSection: "Boş bölüm", chooseTitleAndType: "Başlığı ve tipini sen seç", addSection: "Bölüm ekle", sideColumn: "Yan sütun", mainColumn: "Ana sütun", fullWidth: "Tam genişlik", allSections: "Tüm bölümler", sectionTitle: "Bölüm başlığı", sectionTitlePlaceholder: "Örn. Gönüllü Çalışmalar", contentType: "İçerik tipi", typeChangeHint: "Tip değişince mevcut metin en yakın alana taşınır.", placement: "Yerleşim", hideSectionSettings: "Bölüm ayarlarını gizle", sectionSettings: "Bu bölüme özel ayarlar", fontSizeDifference: "Yazı boyutu farkı", spaceAbove: "Üst boşluk", itemSpacing: "Öğe aralığı", other: "Diğer", showHeading: "Başlığı göster", startOnNewPage: "Yeni sayfada başlat",
  },
  en: {
    sections: "Sections", dragAndName: "Drag to reorder · choose every name", documentAndTarget: "Document and target", documentInfo: "Document details", personalAndContact: "Personal and contact details", fullName: "Full name", fields: (count: number) => `${count} field${count === 1 ? "" : "s"}`, untitledSection: "Untitled section", hideSection: "Hide section", showSection: "Show section", sectionActions: (title: string) => `${title} actions`, moveUp: "Move up", moveDown: "Move down", duplicate: "Duplicate", copySuffix: "(copy)", delete: "Delete", blankSection: "Blank section", chooseTitleAndType: "Choose the title and type", addSection: "Add section", sideColumn: "Side column", mainColumn: "Main column", fullWidth: "Full width", allSections: "All sections", sectionTitle: "Section title", sectionTitlePlaceholder: "e.g. Volunteering", contentType: "Content type", typeChangeHint: "Existing text moves to the closest matching field when the type changes.", placement: "Placement", hideSectionSettings: "Hide section settings", sectionSettings: "Settings for this section", fontSizeDifference: "Font-size difference", spaceAbove: "Space above", itemSpacing: "Item spacing", other: "Other", showHeading: "Show heading", startOnNewPage: "Start on a new page",
  },
} as const;
