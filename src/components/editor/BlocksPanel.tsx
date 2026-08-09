"use client";

import { useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ChevronRight, Copy, Eye, EyeOff, GripVertical, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { BlockContentEditor } from "@/components/editor/BlockContentEditor";
import { BlockPreview } from "@/components/editor/BlockPreview";
import { Choice, Field, Slider, Toggle } from "@/components/editor/fields";
import { useDragSort } from "@/components/editor/useDragSort";
import { blockKindHints, blockKindLabels, convertBlockContent, createBlock } from "@/lib/blocks";
import { blockPresets } from "@/lib/i18n";
import { BLOCK_KINDS, type BlockKind, type ResumeBlock, type ResumeDocument } from "@/types/resume";

type Props = {
  document: ResumeDocument;
  /** Accordion'da önizlemesi açık satır: blok id'si ya da "__document" / "__header". */
  activeBlockId: string | null;
  /** Dolu ise blok, ayrı tam-ekran düzenleme modunda gösterilir. */
  editingBlockId: string | null;
  onSelect: (rowId: string) => void;
  onBack: () => void;
  /** Önizlemeden "Düzenle"ye basılınca ayrı düzenleme ekranına götürür. */
  onEdit: (rowId: string) => void;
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
  activeBlockId,
  editingBlockId,
  onSelect,
  onBack,
  onEdit,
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
  const text = blocksText[document.locale];

  // Ayrı tam-ekran düzenleme: "Düzenle"ye basılan blok formda açılır, liste gizlenir.
  const editingBlock = editingBlockId ? document.blocks.find((block) => block.id === editingBlockId) : null;
  if (editingBlock) {
    return (
      <div className="panel-stack">
        <BlockDetail
          block={editingBlock}
          document={document}
          onBack={onBack}
          onUpdate={(updater) => onUpdateBlock(editingBlock.id, updater)}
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

        <div className="block-list">
          <MetaRow
            index="00"
            title={text.documentAndTarget}
            summary={[document.title, document.targetRole].filter(Boolean).join(" · ") || text.documentInfo}
            open={activeBlockId === "__document"}
            editLabel={text.edit}
            onToggle={onSelectDocument}
            onEdit={() => onEdit("__document")}
          >
            <ul className="block-preview-list">
              <li>
                <strong>{document.title || text.documentInfo}</strong>
                {document.targetRole && <span>{document.targetRole}</span>}
              </li>
            </ul>
          </MetaRow>
          <MetaRow
            index="01"
            title={text.personalAndContact}
            summary={`${document.header.fullName || text.fullName} · ${text.fields(document.header.fields.length)}`}
            open={activeBlockId === "__header"}
            editLabel={text.edit}
            onToggle={onSelectHeader}
            onEdit={() => onEdit("__header")}
          >
            {document.header.fields.length > 0 ? (
              <ul className="block-preview-list">
                <li><strong>{text.fullName}</strong><span>{document.header.fullName || "—"}</span></li>
                {document.header.fields.map((field) => (
                  <li key={field.id}><strong>{field.label || "—"}</strong><span>{field.value || "—"}</span></li>
                ))}
              </ul>
            ) : (
              <p className="block-preview-empty">{document.header.fullName || text.fullName}</p>
            )}
          </MetaRow>

          {document.blocks.map((block, index) => {
            const open = block.id === activeBlockId;
            return (
              <div
                key={block.id}
                className="block-item"
                data-active={open || undefined}
                data-hidden={!block.visible || undefined}
                data-overflow={block.id === overflowBlockId || undefined}
                {...itemProps(index)}
              >
                <div className="block-row">
                <span className="drag-handle" aria-hidden="true" {...handleProps(index)}>
                  <GripVertical size={16} />
                </span>
                <button
                  type="button"
                  className="block-open"
                  aria-expanded={open}
                  onClick={() => onSelect(block.id)}
                >
                  <ChevronRight className="block-caret" size={15} aria-hidden="true" />
                  <span className="block-open-text">
                    <strong>{block.title || text.untitledSection}</strong>
                    <small>
                      {blockKindLabels[document.locale][block.content.kind]}
                      {twoColumns && ` · ${columnLabel(block.column, document.locale)}`}
                    </small>
                  </span>
                </button>
                <div className="block-row-actions">
                  <button
                    type="button"
                    className="block-visibility"
                    title={block.visible ? text.hideSection : text.showSection}
                    aria-label={block.visible ? text.hideSection : text.showSection}
                    aria-pressed={!block.visible}
                    onClick={() => onUpdateBlock(block.id, (current) => ({ ...current, visible: !current.visible }))}
                  >
                    {block.visible ? <Eye size={16} aria-hidden="true" /> : <EyeOff size={16} aria-hidden="true" />}
                  </button>
                  <details className="block-menu">
                    <summary aria-label={text.sectionActions(block.title || text.untitledSection)}>
                      <MoreHorizontal size={16} aria-hidden="true" />
                    </summary>
                    <div className="block-menu-popover">
                      <button type="button" disabled={index === 0} onClick={() => onMoveBlock(index, index - 1)}>
                        <ArrowUp size={14} aria-hidden="true" /> {text.moveUp}
                      </button>
                      <button type="button" disabled={index === document.blocks.length - 1} onClick={() => onMoveBlock(index, index + 1)}>
                        <ArrowDown size={14} aria-hidden="true" /> {text.moveDown}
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
                        <Copy size={14} aria-hidden="true" /> {text.duplicate}
                      </button>
                      <button
                        type="button"
                        className="danger-text"
                        onClick={() => {
                          onRemoveBlock(block.id);
                        }}
                      >
                        <Trash2 size={14} aria-hidden="true" /> {text.delete}
                      </button>
                    </div>
                  </details>
                </div>
                </div>
                {open && (
                  <div className="block-inline-detail">
                    <BlockPreview content={block.content} locale={document.locale} />
                    <button type="button" className="secondary-button preview-edit" onClick={() => onEdit(block.id)}>
                      <Pencil size={14} aria-hidden="true" /> {text.edit}
                    </button>
                  </div>
                )}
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

/**
 * "00 Belge" ve "01 Kişisel bilgiler" satırları. Blok satırlarıyla aynı accordion
 * formatını kullanır (sol sütunda numara, aynı caret ve açılır önizleme); farkı,
 * sürüklenip silinememeleri ve "Düzenle"nin HeaderPanel ekranına götürmesidir.
 */
function MetaRow({
  index,
  title,
  summary,
  open,
  editLabel,
  onToggle,
  onEdit,
  children,
}: {
  index: string;
  title: string;
  summary: string;
  open: boolean;
  editLabel: string;
  onToggle: () => void;
  onEdit: () => void;
  children: ReactNode;
}) {
  return (
    <div className="block-item meta-item" data-active={open || undefined}>
      <div className="block-row">
        <span className="meta-index" aria-hidden="true">{index}</span>
        <button type="button" className="block-open" aria-expanded={open} onClick={onToggle}>
          <ChevronRight className="block-caret" size={15} aria-hidden="true" />
          <span className="block-open-text">
            <strong>{title}</strong>
            <small>{summary}</small>
          </span>
        </button>
      </div>
      {open && (
        <div className="block-inline-detail">
          {children}
          <button type="button" className="secondary-button preview-edit" onClick={onEdit}>
            <Pencil size={14} aria-hidden="true" /> {editLabel}
          </button>
        </div>
      )}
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
  inline = false,
}: {
  block: ResumeBlock;
  document: ResumeDocument;
  onBack: () => void;
  onUpdate: (updater: (block: ResumeBlock) => ResumeBlock) => void;
  /** Accordion içinde açıldığında satır başlığı zaten görünür; tekrar başlık/geri butonu çizmeyiz. */
  inline?: boolean;
}) {
  const [showStyle, setShowStyle] = useState(false);
  const twoColumns = document.page.columns === 2;
  const text = blocksText[document.locale];

  return (
    <section className={inline ? "block-detail-body" : "editor-card block-detail content-detail-card"}>
      {inline ? (
        <p className="inline-detail-hint">{blockKindHints[document.locale][block.content.kind]}</p>
      ) : (
        <div className="detail-heading">
          <button type="button" className="detail-back" onClick={onBack}>
            ← {text.allSections}
          </button>
          <div>
            <h2>{block.title || text.untitledSection}</h2>
            <small>{blockKindHints[document.locale][block.content.kind]}</small>
          </div>
        </div>
      )}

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
    sections: "Bölümler", dragAndName: "Sürükleyerek sırala · adı sen belirle", edit: "Düzenle", documentAndTarget: "Belge ve hedef", documentInfo: "Belge bilgileri", personalAndContact: "Kişisel bilgiler ve iletişim", fullName: "Ad soyad", fields: (count: number) => `${count} alan`, untitledSection: "Adsız bölüm", hideSection: "Bölümü gizle", showSection: "Bölümü göster", sectionActions: (title: string) => `${title} işlemleri`, moveUp: "Yukarı taşı", moveDown: "Aşağı taşı", duplicate: "Çoğalt", copySuffix: "(kopya)", delete: "Sil", blankSection: "Boş bölüm", chooseTitleAndType: "Başlığı ve tipini sen seç", addSection: "Bölüm ekle", sideColumn: "Yan sütun", mainColumn: "Ana sütun", fullWidth: "Tam genişlik", allSections: "Tüm bölümler", sectionTitle: "Bölüm başlığı", sectionTitlePlaceholder: "Örn. Gönüllü Çalışmalar", contentType: "İçerik tipi", typeChangeHint: "Tip değişince mevcut metin en yakın alana taşınır.", placement: "Yerleşim", hideSectionSettings: "Bölüm ayarlarını gizle", sectionSettings: "Bu bölüme özel ayarlar", fontSizeDifference: "Yazı boyutu farkı", spaceAbove: "Üst boşluk", itemSpacing: "Öğe aralığı", other: "Diğer", showHeading: "Başlığı göster", startOnNewPage: "Yeni sayfada başlat",
  },
  en: {
    sections: "Sections", dragAndName: "Drag to reorder · choose every name", edit: "Edit", documentAndTarget: "Document and target", documentInfo: "Document details", personalAndContact: "Personal and contact details", fullName: "Full name", fields: (count: number) => `${count} field${count === 1 ? "" : "s"}`, untitledSection: "Untitled section", hideSection: "Hide section", showSection: "Show section", sectionActions: (title: string) => `${title} actions`, moveUp: "Move up", moveDown: "Move down", duplicate: "Duplicate", copySuffix: "(copy)", delete: "Delete", blankSection: "Blank section", chooseTitleAndType: "Choose the title and type", addSection: "Add section", sideColumn: "Side column", mainColumn: "Main column", fullWidth: "Full width", allSections: "All sections", sectionTitle: "Section title", sectionTitlePlaceholder: "e.g. Volunteering", contentType: "Content type", typeChangeHint: "Existing text moves to the closest matching field when the type changes.", placement: "Placement", hideSectionSettings: "Hide section settings", sectionSettings: "Settings for this section", fontSizeDifference: "Font-size difference", spaceAbove: "Space above", itemSpacing: "Item spacing", other: "Other", showHeading: "Show heading", startOnNewPage: "Start on a new page",
  },
} as const;
