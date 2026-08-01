"use client";

import { useRef, useState } from "react";
import { Choice, Field, Slider, Toggle } from "@/components/editor/fields";
import { useDragSort } from "@/components/editor/useDragSort";
import { moveItem, uid } from "@/lib/blocks";
import { loadPortrait } from "@/lib/photo";
import type { HeaderPhoto, HeaderSettings, ResumeDocument } from "@/types/resume";

const DEFAULT_PHOTO: Omit<HeaderPhoto, "dataUrl"> = {
  shape: "circle",
  size: 26,
  position: "left",
};

function PhotoField({
  photo,
  onChange,
}: {
  photo: HeaderPhoto | null;
  onChange: (photo: HeaderPhoto | null) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function pick(file?: File) {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const { dataUrl } = await loadPortrait(file);
      onChange({ ...(photo ?? DEFAULT_PHOTO), dataUrl });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Görsel yüklenemedi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="photo-field">
      <div className="photo-preview" data-shape={photo?.shape ?? "circle"}>
        {photo ? (
          // Data URL olduğu için next/image'ın optimizasyonuna konu değil.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo.dataUrl} alt="Yüklenen portre" />
        ) : (
          <span aria-hidden="true">◍</span>
        )}
      </div>

      <div className="photo-controls">
        <div className="inline-actions">
          <button type="button" className="secondary-button" onClick={() => input.current?.click()} disabled={busy}>
            {busy ? "İşleniyor…" : photo ? "Değiştir" : "Fotoğraf ekle"}
          </button>
          {photo && (
            <button type="button" className="danger-text small-button" onClick={() => onChange(null)}>
              Kaldır
            </button>
          )}
          <input
            ref={input}
            className="sr-only"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              void pick(file);
            }}
          />
        </div>

        {error && <p className="status-banner error">{error}</p>}

        {photo ? (
          <>
            <Choice
              label="Şekil"
              value={photo.shape}
              options={[
                { value: "circle", label: "Daire" },
                { value: "rounded", label: "Yuvarlak köşe" },
                { value: "square", label: "Kare" },
              ]}
              onChange={(shape) => onChange({ ...photo, shape })}
            />
            <Choice
              label="Konum"
              value={photo.position}
              options={[
                { value: "left", label: "Solda" },
                { value: "right", label: "Sağda" },
              ]}
              onChange={(position) => onChange({ ...photo, position })}
            />
            <Slider
              label="Boyut"
              min={15}
              max={45}
              step={1}
              value={photo.size}
              format={(value) => `${value} mm`}
              onChange={(size) => onChange({ ...photo, size })}
            />
          </>
        ) : (
          <p className="muted-copy">
            Kare kırpılır ve küçültülür; belge içinde saklandığı için yedeğinle birlikte taşınır.
            ABD, Kanada ve İngiltere başvurularında fotoğraf önerilmez.
          </p>
        )}
      </div>
    </section>
  );
}

export function HeaderPanel({
  document,
  onDocument,
  onHeader,
}: {
  document: ResumeDocument;
  onDocument: (patch: Partial<ResumeDocument>) => void;
  onHeader: (patch: Partial<HeaderSettings>) => void;
}) {
  const { header, theme } = document;
  const move = (from: number, to: number) => onHeader({ fields: moveItem(header.fields, from, to) });
  const { itemProps } = useDragSort(move);

  const patchField = (index: number, changes: Partial<HeaderSettings["fields"][number]>) =>
    onHeader({
      fields: header.fields.map((field, current) =>
        current === index ? { ...field, ...changes } : field,
      ),
    });

  return (
    <div className="panel-stack">
      <section className="editor-card">
        <div className="card-heading">
          <div>
            <span>00</span>
            <h2>Belge</h2>
          </div>
          <small>Yalnızca uygulama içinde görünür</small>
        </div>
        <div className="two-col">
          <Field
            label="Belge adı"
            value={document.title}
            onChange={(title) => onDocument({ title })}
          />
          <Field
            label="Hedef pozisyon"
            value={document.targetRole}
            placeholder="Yazılım Mühendisi"
            hint="ATS eşleşmesinde ve dosya adında kullanılır."
            onChange={(targetRole) => onDocument({ targetRole })}
          />
        </div>
      </section>

      <section className="editor-card">
        <div className="card-heading">
          <div>
            <span>01</span>
            <h2>Başlık alanı</h2>
          </div>
          <small>Alan adlarını sen belirlersin</small>
        </div>

        <PhotoField photo={header.photo} onChange={(photo) => onHeader({ photo })} />

        <div className="two-col">
          <Field
            label="Ad soyad"
            value={header.fullName}
            onChange={(fullName) => onHeader({ fullName })}
          />
          <Field
            label="Ünvan"
            value={header.headline}
            placeholder="Full Stack Yazılım Mühendisi"
            onChange={(headline) => onHeader({ headline })}
          />
        </div>

        <div className="two-col">
          <Choice
            label="Hizalama"
            value={header.align}
            options={[
              { value: "left", label: "Sola" },
              { value: "center", label: "Ortaya" },
            ]}
            onChange={(align) => onHeader({ align })}
          />
          <Slider
            label="Ad boyutu"
            min={0}
            max={12}
            step={0.5}
            value={header.nameSizeDelta}
            format={(value) => `${(theme.baseFontSize + value).toFixed(1)} pt`}
            onChange={(nameSizeDelta) => onHeader({ nameSizeDelta })}
          />
          <Field
            label="Alan ayracı"
            value={header.separator}
            onChange={(separator) => onHeader({ separator })}
          />
          <div className="field">
            <span>Seçenekler</span>
            <Toggle
              label="Ünvanı göster"
              checked={header.showHeadline}
              onChange={(showHeadline) => onHeader({ showHeadline })}
            />
          </div>
        </div>

        <div className="item-stack">
          {header.fields.map((field, index) => (
            <article className="item-card compact" key={field.id} {...itemProps(index)}>
              <span className="drag-handle" aria-hidden="true">
                ⠿
              </span>
              <div className="two-col grow">
                <Field
                  label="Alan adı"
                  value={field.label}
                  onChange={(label) => patchField(index, { label })}
                />
                <Field
                  label="Değer"
                  value={field.value}
                  onChange={(value) => patchField(index, { value })}
                />
                <Field
                  label="Bağlantı (isteğe bağlı)"
                  value={field.href}
                  placeholder="https://…"
                  hint="Dolu olursa PDF'te tıklanabilir bağlantı olur."
                  onChange={(href) => patchField(index, { href })}
                />
              </div>
              <div className="sortable-actions">
                <button type="button" aria-label="Yukarı taşı" onClick={() => move(index, index - 1)}>
                  ↑
                </button>
                <button type="button" aria-label="Aşağı taşı" onClick={() => move(index, index + 1)}>
                  ↓
                </button>
                <button
                  type="button"
                  aria-label={field.visible ? "Gizle" : "Göster"}
                  onClick={() => patchField(index, { visible: !field.visible })}
                >
                  {field.visible ? "◉" : "○"}
                </button>
                <button
                  type="button"
                  aria-label="Sil"
                  className="danger-text"
                  onClick={() =>
                    onHeader({ fields: header.fields.filter((current) => current.id !== field.id) })
                  }
                >
                  ✕
                </button>
              </div>
            </article>
          ))}
        </div>

        <button
          type="button"
          className="secondary-button"
          onClick={() =>
            onHeader({
              fields: [
                ...header.fields,
                { id: uid(), label: "", value: "", href: "", visible: true },
              ],
            })
          }
        >
          + Alan ekle
        </button>
      </section>
    </div>
  );
}
