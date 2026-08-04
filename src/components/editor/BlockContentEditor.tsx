"use client";

import { Field, SortableCardHeader, TextArea } from "@/components/editor/fields";
import { useDragSort } from "@/components/editor/useDragSort";
import { achievementIconLabel, ACHIEVEMENT_ICON_IDS } from "@/lib/achievement-icons";
import { createTimelineItem, moveItem, uid } from "@/lib/blocks";
import { ACTION_VERBS, appendBulletStarter } from "@/lib/bullet-assistant";
import { SAFE_TEXT_MAX_LENGTH } from "@/lib/limits";
import type {
  AchievementItem,
  BlockContent,
  BulletItem,
  PairItem,
  TagGroup,
  TimelineItem,
} from "@/types/resume";
import type { Locale } from "@/types/resume";

type Props = {
  content: BlockContent;
  locale: Locale;
  onChange: (content: BlockContent) => void;
};

export function BlockContentEditor({ content, locale, onChange }: Props) {
  const text = contentText[locale];
  switch (content.kind) {
    case "text":
      return (
        <TextArea
          label={text.text}
          rows={6}
          value={content.text}
          maxLength={SAFE_TEXT_MAX_LENGTH}
          placeholder={text.textPlaceholder}
          hint={text.characterHint(content.text.trim().length)}
          onChange={(text) => onChange({ ...content, text })}
        />
      );
    case "timeline":
      return (
        <TimelineEditor
          items={content.items}
          locale={locale}
          onChange={(items) => onChange({ ...content, items })}
        />
      );
    case "tags":
      return (
        <TagsEditor locale={locale} groups={content.groups} onChange={(groups) => onChange({ ...content, groups })} />
      );
    case "pairs":
      return <PairsEditor locale={locale} pairs={content.pairs} onChange={(pairs) => onChange({ ...content, pairs })} />;
    case "bullets":
      return (
        <BulletsEditor
          bullets={content.bullets}
          locale={locale}
          onChange={(bullets) => onChange({ ...content, bullets })}
        />
      );
    case "achievements":
      return (
        <AchievementsEditor
          items={content.items}
          columns={content.columns}
          locale={locale}
          onChange={(patch) => onChange({ ...content, ...patch })}
        />
      );
  }
}

function TimelineEditor({
  items,
  locale,
  onChange,
}: {
  items: TimelineItem[];
  locale: Locale;
  onChange: (items: TimelineItem[]) => void;
}) {
  const text = contentText[locale];
  const move = (from: number, to: number) => onChange(moveItem(items, from, to));
  const { itemProps, handleProps } = useDragSort(move);
  const patch = (index: number, changes: Partial<TimelineItem>) =>
    onChange(items.map((item, current) => (current === index ? { ...item, ...changes } : item)));

  return (
    <div className="item-stack">
      {items.map((item, index) => (
        <article className="item-card" key={item.id} {...itemProps(index)}>
          <SortableCardHeader
            title={item.title || <span className="muted-copy">{text.untitledEntry}</span>}
            locale={locale}
            dragHandleProps={handleProps(index)}
            onMoveUp={() => move(index, index - 1)}
            onMoveDown={() => move(index, index + 1)}
            onRemove={() => onChange(items.filter((current) => current.id !== item.id))}
          />
          <div className="two-col">
            <Field label={text.title} value={item.title} onChange={(title) => patch(index, { title })} />
            <Field
              label={text.organization}
              value={item.organization}
              onChange={(organization) => patch(index, { organization })}
            />
            <Field
              label={text.start}
              value={item.startDate}
              placeholder={text.startPlaceholder}
              onChange={(startDate) => patch(index, { startDate })}
            />
            <Field
              label={text.end}
              value={item.endDate}
              placeholder={text.present}
              onChange={(endDate) => patch(index, { endDate })}
            />
            <Field
              label={text.location}
              value={item.location}
              onChange={(location) => patch(index, { location })}
            />
            <Field label={text.link} value={item.url} onChange={(url) => patch(index, { url })} />
          </div>
          <TextArea
            label={text.bulletsPerLine}
            rows={Math.min(8, Math.max(3, item.highlights.length + 1))}
            value={item.highlights.join("\n")}
            hint={bulletHint(item.highlights, locale)}
            onChange={(value) => patch(index, { highlights: value.split("\n") })}
          />
          <BulletAssistant
            locale={locale}
            onSelect={(verb) => patch(index, { highlights: appendBulletStarter(item.highlights, verb) })}
          />
        </article>
      ))}
      <button
        type="button"
        className="secondary-button"
        onClick={() => onChange([...items, createTimelineItem()])}
      >
        + {text.addEntry}
      </button>
    </div>
  );
}

function BulletAssistant({ locale, onSelect }: { locale: Locale; onSelect: (verb: string) => void }) {
  const text = contentText[locale];
  return (
    <details className="bullet-assistant">
      <summary>
        <span>{text.bulletAssistant}</span>
        <small>{text.bulletFormula}</small>
      </summary>
      <div className="bullet-assistant-content">
        <p>{text.bulletAssistantHint}</p>
        <div className="bullet-verb-list">
          {ACTION_VERBS[locale].map((verb) => (
            <button
              key={verb}
              type="button"
              onClick={() => onSelect(verb)}
              aria-label={text.startWithVerb(verb)}
            >
              + {verb}
            </button>
          ))}
        </div>
      </div>
    </details>
  );
}

/** Uzun maddeler tek satıra sığmaz ve okunurluğu düşürür; kullanıcıyı erken uyarır. */
function bulletHint(highlights: string[], locale: Locale) {
  const text = contentText[locale];
  const filled = highlights.filter((line) => line.trim());
  const longest = filled.reduce((max, line) => Math.max(max, line.length), 0);
  if (filled.length === 0) return text.bulletRecommendation;
  return text.bulletStats(filled.length, longest, longest > 180);
}

function TagsEditor({
  groups,
  locale,
  onChange,
}: {
  groups: TagGroup[];
  locale: Locale;
  onChange: (groups: TagGroup[]) => void;
}) {
  const text = contentText[locale];
  const move = (from: number, to: number) => onChange(moveItem(groups, from, to));
  const { itemProps, handleProps } = useDragSort(move);
  const patch = (index: number, changes: Partial<TagGroup>) =>
    onChange(groups.map((group, current) => (current === index ? { ...group, ...changes } : group)));

  return (
    <div className="item-stack">
      {groups.map((group, index) => (
        <article className="item-card" key={group.id} {...itemProps(index)}>
          <SortableCardHeader
            title={group.label || <span className="muted-copy">{text.untitledGroup}</span>}
            locale={locale}
            dragHandleProps={handleProps(index)}
            onMoveUp={() => move(index, index - 1)}
            onMoveDown={() => move(index, index + 1)}
            onRemove={() => onChange(groups.filter((current) => current.id !== group.id))}
          />
          <div className="two-col">
            <Field
              label={text.groupName}
              value={group.label}
              placeholder={text.groupNamePlaceholder}
              onChange={(label) => patch(index, { label })}
            />
            <Field
              label={text.tagsCommaSeparated}
              value={group.tags.join(", ")}
              hint={text.tags(group.tags.length)}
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
        + {text.addGroup}
      </button>
    </div>
  );
}

function PairsEditor({
  pairs,
  locale,
  onChange,
}: {
  pairs: PairItem[];
  locale: Locale;
  onChange: (pairs: PairItem[]) => void;
}) {
  const text = contentText[locale];
  const move = (from: number, to: number) => onChange(moveItem(pairs, from, to));
  const { itemProps, handleProps } = useDragSort(move);
  const patch = (index: number, changes: Partial<PairItem>) =>
    onChange(pairs.map((pair, current) => (current === index ? { ...pair, ...changes } : pair)));

  return (
    <div className="item-stack">
      {pairs.map((pair, index) => (
        <article className="item-card" key={pair.id} {...itemProps(index)}>
          <SortableCardHeader
            title={pair.name || <span className="muted-copy">{text.untitledEntry}</span>}
            locale={locale}
            dragHandleProps={handleProps(index)}
            onMoveUp={() => move(index, index - 1)}
            onMoveDown={() => move(index, index + 1)}
            onRemove={() => onChange(pairs.filter((current) => current.id !== pair.id))}
          />
          <div className="two-col">
            <Field label={text.name} value={pair.name} onChange={(name) => patch(index, { name })} />
            <Field label={text.detail} value={pair.detail} onChange={(detail) => patch(index, { detail })} />
            <Field
              label={text.rightSideInfo}
              value={pair.meta}
              placeholder="2025"
              onChange={(meta) => patch(index, { meta })}
            />
            <Field label={text.link} value={pair.url} onChange={(url) => patch(index, { url })} />
          </div>
        </article>
      ))}
      <button
        type="button"
        className="secondary-button"
        onClick={() => onChange([...pairs, { id: uid(), name: "", detail: "", meta: "", url: "" }])}
      >
        + {text.addEntry}
      </button>
    </div>
  );
}

function BulletsEditor({
  bullets,
  locale,
  onChange,
}: {
  bullets: BulletItem[];
  locale: Locale;
  onChange: (bullets: BulletItem[]) => void;
}) {
  const text = contentText[locale];
  return (
    <TextArea
      label={text.bulletsPerLine}
      rows={Math.min(10, Math.max(3, bullets.length + 1))}
      value={bullets.map((bullet) => bullet.text).join("\n")}
      hint={text.bullets(bullets.filter((bullet) => bullet.text.trim()).length)}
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

/**
 * Öne çıkanlar düzenleyicisi. Kartlar kısa olduğu için her kart tek satırda
 * başlık + açıklama olarak düzenlenir; ayrı bir kart penceresi açmak bu kadar
 * kısa içerik için gereksiz tıklama üretiyordu.
 */
function AchievementsEditor({
  items,
  columns,
  locale,
  onChange,
}: {
  items: AchievementItem[];
  columns: 1 | 2 | 3;
  locale: Locale;
  onChange: (patch: { items?: AchievementItem[]; columns?: 1 | 2 | 3 }) => void;
}) {
  const text = contentText[locale];
  const patchItem = (index: number, patch: Partial<AchievementItem>) =>
    onChange({ items: items.map((item, at) => (at === index ? { ...item, ...patch } : item)) });

  return (
    <div className="stack-sm">
      <label className="field">
        <span>{text.perRow}</span>
        <select
          value={columns}
          onChange={(event) => onChange({ columns: Number(event.target.value) as 1 | 2 | 3 })}
        >
          <option value={1}>1</option>
          <option value={2}>2</option>
          <option value={3}>3</option>
        </select>
      </label>

      {items.map((item, index) => (
        <div className="editor-card" key={item.id}>
          <SortableCardHeader
            title={item.title.trim() || text.untitledAchievement}
            locale={locale}
            onMoveUp={() => onChange({ items: moveItem(items, index, index - 1) })}
            onMoveDown={() => onChange({ items: moveItem(items, index, index + 1) })}
            onRemove={() =>
              onChange({
                // Son kart silinince blok boş kalmasın; yerine boş bir kart konur.
                items: items.length > 1
                  ? items.filter((_, at) => at !== index)
                  : [{ id: uid(), title: "", text: "", icon: "" }],
              })
            }
          />
          <Field
            label={text.achievementTitle}
            value={item.title}
            placeholder={text.achievementTitlePlaceholder}
            onChange={(title) => patchItem(index, { title })}
          />
          <label className="field">
            <span>{text.achievementIcon}</span>
            <select value={item.icon} onChange={(event) => patchItem(index, { icon: event.target.value })}>
              <option value="">{text.noIcon}</option>
              {ACHIEVEMENT_ICON_IDS.map((iconId) => (
                <option key={iconId} value={iconId}>
                  {achievementIconLabel(iconId, locale)}
                </option>
              ))}
            </select>
          </label>
          <TextArea
            label={text.achievementText}
            rows={3}
            value={item.text}
            placeholder={text.achievementTextPlaceholder}
            onChange={(value) => patchItem(index, { text: value })}
          />
        </div>
      ))}

      <button
        type="button"
        className="secondary-button"
        onClick={() => onChange({ items: [...items, { id: uid(), title: "", text: "", icon: "" }] })}
      >
        {text.addAchievement}
      </button>
    </div>
  );
}

const contentText = {
  tr: {
    text: "Metin", textPlaceholder: "Boş satır bırakarak yeni paragraf başlatabilirsin.", characterHint: (count: number) => `${count} / ${SAFE_TEXT_MAX_LENGTH} karakter · boş satır yeni paragraf açar`, untitledEntry: "Adsız kayıt", title: "Başlık", organization: "Kurum", start: "Başlangıç", startPlaceholder: "Oca 2024", end: "Bitiş", present: "Devam", location: "Konum", link: "Bağlantı", bulletsPerLine: "Maddeler · her satır bir madde", addEntry: "Kayıt ekle", bulletRecommendation: "Sonuç odaklı 2–4 madde önerilir.", bulletStats: (count: number, longest: number, shorten: boolean) => `${count} madde · en uzunu ${longest} karakter${shorten ? ", kısaltmayı düşün." : ""}`, bulletAssistant: "Madde yardımcısı", bulletFormula: "Fiil + katkı + ölçülebilir sonuç", bulletAssistantHint: "Bir fiil seç; yeni maddeye yalnızca başlangıcı eklenir. Devamını kendi deneyimine göre yaz.", startWithVerb: (verb: string) => `${verb} ile madde başlat`, untitledGroup: "Adsız grup", groupName: "Grup adı", groupNamePlaceholder: "Diller", tagsCommaSeparated: "Etiketler · virgülle ayır", tags: (count: number) => `${count} etiket`, addGroup: "Grup ekle", name: "Ad", detail: "Detay", rightSideInfo: "Sağdaki bilgi", bullets: (count: number) => `${count} madde`,
    perRow: "Satır başına kart", untitledAchievement: "Adsız başarı", achievementTitle: "Başlık",
    achievementTitlePlaceholder: "Gelir artışı", achievementText: "Açıklama",
    achievementTextPlaceholder: "Ne yaptın ve sonucu ne oldu? Bir iki cümle yeter.",
    addAchievement: "Kart ekle", achievementIcon: "İkon", noIcon: "İkon yok",
  },
  en: {
    text: "Text", textPlaceholder: "Leave a blank line to start a new paragraph.", characterHint: (count: number) => `${count} / ${SAFE_TEXT_MAX_LENGTH} characters · a blank line starts a new paragraph`, untitledEntry: "Untitled entry", title: "Title", organization: "Organization", start: "Start", startPlaceholder: "Jan 2024", end: "End", present: "Present", location: "Location", link: "Link", bulletsPerLine: "Bullets · one per line", addEntry: "Add entry", bulletRecommendation: "Two to four outcome-focused bullets are recommended.", bulletStats: (count: number, longest: number, shorten: boolean) => `${count} bullet${count === 1 ? "" : "s"} · longest is ${longest} characters${shorten ? "; consider shortening it." : ""}`, bulletAssistant: "Bullet helper", bulletFormula: "Verb + contribution + measurable result", bulletAssistantHint: "Choose a verb to add only the start of a new bullet, then complete it with your own experience.", startWithVerb: (verb: string) => `Start a bullet with ${verb}`, untitledGroup: "Untitled group", groupName: "Group name", groupNamePlaceholder: "Languages", tagsCommaSeparated: "Tags · comma separated", tags: (count: number) => `${count} tag${count === 1 ? "" : "s"}`, addGroup: "Add group", name: "Name", detail: "Detail", rightSideInfo: "Right-side info", bullets: (count: number) => `${count} bullet${count === 1 ? "" : "s"}`,
    perRow: "Cards per row", untitledAchievement: "Untitled achievement", achievementTitle: "Title",
    achievementTitlePlaceholder: "Revenue growth", achievementText: "Description",
    achievementTextPlaceholder: "What did you do and what came of it? A sentence or two is enough.",
    addAchievement: "Add card", achievementIcon: "Icon", noIcon: "No icon",
  },
} as const;
