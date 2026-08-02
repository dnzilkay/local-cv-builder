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
  const { itemProps } = useDragSort(onMoveBlock);
  const [adding, setAdding] = useState(false);
  const twoColumns = document.page.columns === 2;
  const activeBlock = document.blocks.find((block) => block.id === activeBlockId);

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
            <h2>Bölümler</h2>
          </div>
          <small>Sürükleyerek sırala · adı sen belirle</small>
        </div>

        <div className="content-fixed-list">
          <button type="button" className="content-nav-row" onClick={onSelectDocument}>
            <span className="content-nav-index">00</span>
            <span>
              <strong>Belge ve hedef</strong>
              <small>{[document.title, document.targetRole].filter(Boolean).join(" · ") || "Belge bilgileri"}</small>
            </span>
            <span aria-hidden="true">›</span>
          </button>
          <button type="button" className="content-nav-row" onClick={onSelectHeader}>
            <span className="content-nav-index">01</span>
            <span>
              <strong>Kişisel bilgiler ve iletişim</strong>
              <small>{document.header.fullName || "Ad soyad"} · {document.header.fields.length} alan</small>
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
                <span className="drag-handle" aria-hidden="true">
                  ⠿
                </span>
                <button
                  type="button"
                  className="block-open"
                  onClick={() => onSelect(block.id)}
                >
                  <strong>{block.title || "Adsız bölüm"}</strong>
                  <small>
                    {blockKindLabels[document.locale][block.content.kind]}
                    {twoColumns && ` · ${columnLabel(block.column)}`}
                  </small>
                </button>
                <div className="block-row-actions">
                  <button
                    type="button"
                    aria-label={block.visible ? "Bölümü gizle" : "Bölümü göster"}
                    aria-pressed={!block.visible}
                    onClick={() => onUpdateBlock(block.id, (current) => ({ ...current, visible: !current.visible }))}
                  >
                    {block.visible ? "◉" : "○"}
                  </button>
                  <details className="block-menu">
                    <summary aria-label={`${block.title || "Adsız bölüm"} işlemleri`}>•••</summary>
                    <div className="block-menu-popover">
                      <button type="button" disabled={index === 0} onClick={() => onMoveBlock(index, index - 1)}>
                        ↑ Yukarı taşı
                      </button>
                      <button type="button" disabled={index === document.blocks.length - 1} onClick={() => onMoveBlock(index, index + 1)}>
                        ↓ Aşağı taşı
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onAddBlock(
                            {
                              ...structuredClone(block),
                              id: crypto.randomUUID(),
                              title: `${block.title} (kopya)`,
                            },
                            index + 1,
                          )
                        }
                      >
                        ⧉ Çoğalt
                      </button>
                      <button
                        type="button"
                        className="danger-text"
                        onClick={() => {
                          onRemoveBlock(block.id);
                        }}
                      >
                        ✕ Sil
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
              Boş bölüm
              <small>Başlığı ve tipini sen seç</small>
            </button>
          </div>
        ) : (
          <button type="button" className="secondary-button" onClick={() => setAdding(true)}>
            + Bölüm ekle
          </button>
        )}
      </section>
    </div>
  );
}

function columnLabel(column: ResumeBlock["column"]) {
  return column === "side" ? "Yan sütun" : column === "main" ? "Ana sütun" : "Tam genişlik";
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

  return (
    <section className="editor-card block-detail content-detail-card">
      <div className="detail-heading">
        <button type="button" className="detail-back" onClick={onBack}>
          ← Tüm bölümler
        </button>
        <div>
          <h2>{block.title || "Adsız bölüm"}</h2>
          <small>{blockKindHints[document.locale][block.content.kind]}</small>
        </div>
      </div>

      <div className="two-col">
        <Field
          label="Bölüm başlığı"
          value={block.title}
          placeholder="Örn. Gönüllü Çalışmalar"
          onChange={(title) => onUpdate((current) => ({ ...current, title }))}
        />
        <label className="field">
          <span>İçerik tipi</span>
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
          <small className="field-hint">Tip değişince mevcut metin en yakın alana taşınır.</small>
        </label>
      </div>

      {twoColumns && (
        <Choice
          label="Yerleşim"
          value={block.column}
          options={[
            { value: "full", label: "Tam genişlik" },
            { value: "main", label: "Ana sütun" },
            { value: "side", label: "Yan sütun" },
          ]}
          onChange={(column) => onUpdate((current) => ({ ...current, column }))}
        />
      )}

      <BlockContentEditor
        content={block.content}
        onChange={(content) => onUpdate((current) => ({ ...current, content }))}
      />

      <button type="button" className="link-button" onClick={() => setShowStyle((value) => !value)}>
        {showStyle ? "Bölüm ayarlarını gizle" : "Bu bölüme özel ayarlar"}
      </button>

      {showStyle && (
        <div className="two-col">
          <Slider
            label="Yazı boyutu farkı"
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
            label="Üst boşluk"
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
            label="Öğe aralığı"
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
            <span>Diğer</span>
            <Toggle
              label="Başlığı göster"
              checked={block.style.headingVisible !== false}
              onChange={(headingVisible) =>
                onUpdate((current) => ({ ...current, style: { ...current.style, headingVisible } }))
              }
            />
            <Toggle
              label="Yeni sayfada başlat"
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
