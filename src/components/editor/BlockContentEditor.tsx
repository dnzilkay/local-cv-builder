"use client";

import { Field, SortableCardHeader, TextArea } from "@/components/editor/fields";
import { useDragSort } from "@/components/editor/useDragSort";
import { createTimelineItem, moveItem, uid } from "@/lib/blocks";
import { SAFE_TEXT_MAX_LENGTH } from "@/lib/limits";
import type {
  BlockContent,
  BulletItem,
  PairItem,
  TagGroup,
  TimelineItem,
} from "@/types/resume";

type Props = {
  content: BlockContent;
  onChange: (content: BlockContent) => void;
};

export function BlockContentEditor({ content, onChange }: Props) {
  switch (content.kind) {
    case "text":
      return (
        <TextArea
          label="Metin"
          rows={6}
          value={content.text}
          maxLength={SAFE_TEXT_MAX_LENGTH}
          placeholder="Boş satır bırakarak yeni paragraf başlatabilirsin."
          hint={`${content.text.trim().length} / ${SAFE_TEXT_MAX_LENGTH} karakter · boş satır yeni paragraf açar`}
          onChange={(text) => onChange({ ...content, text })}
        />
      );
    case "timeline":
      return (
        <TimelineEditor
          items={content.items}
          onChange={(items) => onChange({ ...content, items })}
        />
      );
    case "tags":
      return (
        <TagsEditor groups={content.groups} onChange={(groups) => onChange({ ...content, groups })} />
      );
    case "pairs":
      return <PairsEditor pairs={content.pairs} onChange={(pairs) => onChange({ ...content, pairs })} />;
    case "bullets":
      return (
        <BulletsEditor
          bullets={content.bullets}
          onChange={(bullets) => onChange({ ...content, bullets })}
        />
      );
  }
}

function TimelineEditor({
  items,
  onChange,
}: {
  items: TimelineItem[];
  onChange: (items: TimelineItem[]) => void;
}) {
  const move = (from: number, to: number) => onChange(moveItem(items, from, to));
  const { itemProps } = useDragSort(move);
  const patch = (index: number, changes: Partial<TimelineItem>) =>
    onChange(items.map((item, current) => (current === index ? { ...item, ...changes } : item)));

  return (
    <div className="item-stack">
      {items.map((item, index) => (
        <article className="item-card" key={item.id} {...itemProps(index)}>
          <SortableCardHeader
            title={item.title || <span className="muted-copy">Adsız kayıt</span>}
            onMoveUp={() => move(index, index - 1)}
            onMoveDown={() => move(index, index + 1)}
            onRemove={() => onChange(items.filter((current) => current.id !== item.id))}
          />
          <div className="two-col">
            <Field label="Başlık" value={item.title} onChange={(title) => patch(index, { title })} />
            <Field
              label="Kurum"
              value={item.organization}
              onChange={(organization) => patch(index, { organization })}
            />
            <Field
              label="Başlangıç"
              value={item.startDate}
              placeholder="Oca 2024"
              onChange={(startDate) => patch(index, { startDate })}
            />
            <Field
              label="Bitiş"
              value={item.endDate}
              placeholder="Devam"
              onChange={(endDate) => patch(index, { endDate })}
            />
            <Field
              label="Konum"
              value={item.location}
              onChange={(location) => patch(index, { location })}
            />
            <Field label="Bağlantı" value={item.url} onChange={(url) => patch(index, { url })} />
          </div>
          <TextArea
            label="Maddeler · her satır bir madde"
            rows={Math.min(8, Math.max(3, item.highlights.length + 1))}
            value={item.highlights.join("\n")}
            hint={bulletHint(item.highlights)}
            onChange={(value) => patch(index, { highlights: value.split("\n") })}
          />
        </article>
      ))}
      <button
        type="button"
        className="secondary-button"
        onClick={() => onChange([...items, createTimelineItem()])}
      >
        + Kayıt ekle
      </button>
    </div>
  );
}

/** Uzun maddeler tek satıra sığmaz ve okunurluğu düşürür; kullanıcıyı erken uyarır. */
function bulletHint(highlights: string[]) {
  const filled = highlights.filter((line) => line.trim());
  const longest = filled.reduce((max, line) => Math.max(max, line.length), 0);
  if (filled.length === 0) return "Sonuç odaklı 2–4 madde önerilir.";
  if (longest > 180) return `${filled.length} madde · en uzunu ${longest} karakter, kısaltmayı düşün.`;
  return `${filled.length} madde · en uzunu ${longest} karakter`;
}

function TagsEditor({
  groups,
  onChange,
}: {
  groups: TagGroup[];
  onChange: (groups: TagGroup[]) => void;
}) {
  const move = (from: number, to: number) => onChange(moveItem(groups, from, to));
  const { itemProps } = useDragSort(move);
  const patch = (index: number, changes: Partial<TagGroup>) =>
    onChange(groups.map((group, current) => (current === index ? { ...group, ...changes } : group)));

  return (
    <div className="item-stack">
      {groups.map((group, index) => (
        <article className="item-card" key={group.id} {...itemProps(index)}>
          <SortableCardHeader
            title={group.label || <span className="muted-copy">Adsız grup</span>}
            onMoveUp={() => move(index, index - 1)}
            onMoveDown={() => move(index, index + 1)}
            onRemove={() => onChange(groups.filter((current) => current.id !== group.id))}
          />
          <div className="two-col">
            <Field
              label="Grup adı"
              value={group.label}
              placeholder="Diller"
              onChange={(label) => patch(index, { label })}
            />
            <Field
              label="Etiketler · virgülle ayır"
              value={group.tags.join(", ")}
              hint={`${group.tags.length} etiket`}
              onChange={(value) =>
                patch(index, {
                  tags: value
                    .split(",")
                    .map((tag) => tag.trim())
                    .filter(Boolean),
                })
              }
            />
          </div>
        </article>
      ))}
      <button
        type="button"
        className="secondary-button"
        onClick={() => onChange([...groups, { id: uid(), label: "", tags: [] }])}
      >
        + Grup ekle
      </button>
    </div>
  );
}

function PairsEditor({
  pairs,
  onChange,
}: {
  pairs: PairItem[];
  onChange: (pairs: PairItem[]) => void;
}) {
  const move = (from: number, to: number) => onChange(moveItem(pairs, from, to));
  const { itemProps } = useDragSort(move);
  const patch = (index: number, changes: Partial<PairItem>) =>
    onChange(pairs.map((pair, current) => (current === index ? { ...pair, ...changes } : pair)));

  return (
    <div className="item-stack">
      {pairs.map((pair, index) => (
        <article className="item-card" key={pair.id} {...itemProps(index)}>
          <SortableCardHeader
            title={pair.name || <span className="muted-copy">Adsız kayıt</span>}
            onMoveUp={() => move(index, index - 1)}
            onMoveDown={() => move(index, index + 1)}
            onRemove={() => onChange(pairs.filter((current) => current.id !== pair.id))}
          />
          <div className="two-col">
            <Field label="Ad" value={pair.name} onChange={(name) => patch(index, { name })} />
            <Field label="Detay" value={pair.detail} onChange={(detail) => patch(index, { detail })} />
            <Field
              label="Sağdaki bilgi"
              value={pair.meta}
              placeholder="2025"
              onChange={(meta) => patch(index, { meta })}
            />
            <Field label="Bağlantı" value={pair.url} onChange={(url) => patch(index, { url })} />
          </div>
        </article>
      ))}
      <button
        type="button"
        className="secondary-button"
        onClick={() => onChange([...pairs, { id: uid(), name: "", detail: "", meta: "", url: "" }])}
      >
        + Kayıt ekle
      </button>
    </div>
  );
}

function BulletsEditor({
  bullets,
  onChange,
}: {
  bullets: BulletItem[];
  onChange: (bullets: BulletItem[]) => void;
}) {
  return (
    <TextArea
      label="Maddeler · her satır bir madde"
      rows={Math.min(10, Math.max(3, bullets.length + 1))}
      value={bullets.map((bullet) => bullet.text).join("\n")}
      hint={`${bullets.filter((bullet) => bullet.text.trim()).length} madde`}
      onChange={(value) =>
        onChange(
          value.split("\n").map((text, index) => ({
            // Satır sayısı değişse bile mevcut kimlikler korunur.
            id: bullets[index]?.id ?? uid(),
            text,
          })),
        )
      }
    />
  );
}
