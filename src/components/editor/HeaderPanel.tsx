"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from "react";
import { Choice, Field, Slider, Toggle } from "@/components/editor/fields";
import { useDragSort } from "@/components/editor/useDragSort";
import { moveItem, uid } from "@/lib/blocks";
import { contactLinkDescription, contactLinkMode } from "@/lib/contact";
import { loadPortrait } from "@/lib/photo";
import {
  hasPortrait,
  type ContactField,
  type HeaderPhoto,
  type HeaderSettings,
  type ResumeDocument,
  type Theme,
} from "@/types/resume";

const DEFAULT_PHOTO: Omit<HeaderPhoto, "dataUrl"> = {
  shape: "circle",
  size: 26,
  position: "left",
};

type CropSource = { file: File; url: string };
type Focus = { x: number; y: number };
type PointerPosition = { x: number; y: number };

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

function pointerDistance(points: PointerPosition[]) {
  return Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
}

function PhotoCropDialog({
  source,
  busy,
  onCancel,
  onApply,
}: {
  source: CropSource;
  busy: boolean;
  onCancel: () => void;
  onApply: (focus: Focus, zoom: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const focusRef = useRef<Focus>({ x: 0.5, y: 0.5 });
  const zoomRef = useRef(1);
  const pointersRef = useRef(new Map<number, PointerPosition>());
  const dragRef = useRef<{ pointerId: number; x: number; y: number; focus: Focus } | null>(null);
  const pinchRef = useRef<{ distance: number; zoom: number } | null>(null);
  const [ready, setReady] = useState(false);
  const [focus, setFocus] = useState<Focus>({ x: 0.5, y: 0.5 });
  const [zoom, setZoom] = useState(1);
  const [dragging, setDragging] = useState(false);

  function changeFocus(next: Focus) {
    const value = { x: clamp(next.x, 0, 1), y: clamp(next.y, 0, 1) };
    focusRef.current = value;
    setFocus(value);
  }

  function changeZoom(next: number) {
    const value = clamp(next, 1, 3);
    zoomRef.current = value;
    setZoom(value);
  }

  function startPointer(event: ReactPointerEvent<HTMLCanvasElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const points = [...pointersRef.current.values()];

    if (points.length === 1) {
      dragRef.current = {
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        focus: focusRef.current,
      };
    } else if (points.length === 2) {
      dragRef.current = null;
      pinchRef.current = { distance: pointerDistance(points), zoom: zoomRef.current };
    }
    setDragging(true);
  }

  function movePointer(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (!pointersRef.current.has(event.pointerId)) return;
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const points = [...pointersRef.current.values()];

    if (points.length >= 2 && pinchRef.current) {
      const distance = pointerDistance(points);
      if (pinchRef.current.distance > 0) {
        changeZoom(pinchRef.current.zoom * (distance / pinchRef.current.distance));
      }
      return;
    }

    const drag = dragRef.current;
    const image = imageRef.current;
    if (!drag || drag.pointerId !== event.pointerId || !image) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const side = Math.min(image.naturalWidth, image.naturalHeight) / zoomRef.current;
    changeFocus({
      x: drag.focus.x - ((event.clientX - drag.x) / bounds.width) * (side / image.naturalWidth),
      y: drag.focus.y - ((event.clientY - drag.y) / bounds.height) * (side / image.naturalHeight),
    });
  }

  function endPointer(event: ReactPointerEvent<HTMLCanvasElement>) {
    pointersRef.current.delete(event.pointerId);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    const remaining = [...pointersRef.current.entries()];
    pinchRef.current = null;
    if (remaining.length === 1) {
      const [pointerId, position] = remaining[0];
      dragRef.current = { pointerId, ...position, focus: focusRef.current };
    } else {
      dragRef.current = null;
      setDragging(false);
    }
  }

  function zoomWithWheel(event: ReactWheelEvent<HTMLCanvasElement>) {
    event.preventDefault();
    changeZoom(zoomRef.current * Math.exp(-event.deltaY * 0.0015));
  }

  function useKeyboard(event: ReactKeyboardEvent<HTMLCanvasElement>) {
    const step = 0.025 / zoomRef.current;
    if (event.key === "+" || event.key === "=") changeZoom(zoomRef.current + 0.1);
    else if (event.key === "-") changeZoom(zoomRef.current - 0.1);
    else if (event.key === "ArrowLeft") changeFocus({ ...focusRef.current, x: focusRef.current.x + step });
    else if (event.key === "ArrowRight") changeFocus({ ...focusRef.current, x: focusRef.current.x - step });
    else if (event.key === "ArrowUp") changeFocus({ ...focusRef.current, y: focusRef.current.y + step });
    else if (event.key === "ArrowDown") changeFocus({ ...focusRef.current, y: focusRef.current.y - step });
    else return;
    event.preventDefault();
  }

  useEffect(() => {
    const image = new Image();
    image.onload = () => {
      imageRef.current = image;
      setReady(true);
    };
    image.src = source.url;
    return () => {
      image.onload = null;
      imageRef.current = null;
    };
  }, [source.url]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const image = imageRef.current;
    if (!canvas || !image || !ready) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    const side = Math.min(image.naturalWidth, image.naturalHeight) / zoom;
    const left = Math.min(
      Math.max(image.naturalWidth * focus.x - side / 2, 0),
      image.naturalWidth - side,
    );
    const top = Math.min(
      Math.max(image.naturalHeight * focus.y - side / 2, 0),
      image.naturalHeight - side,
    );
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, left, top, side, side, 0, 0, canvas.width, canvas.height);
  }, [focus, ready, zoom]);

  return (
    <div className="crop-dialog" role="dialog" aria-modal="true" aria-labelledby="crop-dialog-title">
      <div className="crop-dialog-panel">
        <div className="crop-dialog-heading">
          <div>
            <h2 id="crop-dialog-title">Fotoğrafı ayarla</h2>
            <p>CV’de görünecek kare alanı belirle.</p>
          </div>
          <button type="button" className="icon-button" onClick={onCancel} aria-label="Pencereyi kapat">
            ✕
          </button>
        </div>

        <div className="crop-preview-stage" data-dragging={dragging || undefined}>
          <canvas
            ref={canvasRef}
            width={600}
            height={600}
            role="application"
            tabIndex={0}
            aria-label="Fotoğraf kırpma alanı. Fotoğrafı sürükleyin, tekerlekle yakınlaştırın."
            aria-describedby="crop-gesture-help"
            onPointerDown={startPointer}
            onPointerMove={movePointer}
            onPointerUp={endPointer}
            onPointerCancel={endPointer}
            onWheel={zoomWithWheel}
            onKeyDown={useKeyboard}
          />
        </div>

        <div className="crop-gesture-toolbar">
          <p id="crop-gesture-help">Sürükleyerek konumlandır · Tekerlekle veya iki parmakla yakınlaştır</p>
          <span>{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            className="link-button"
            onClick={() => {
              changeFocus({ x: 0.5, y: 0.5 });
              changeZoom(1);
            }}
          >
            Sıfırla
          </button>
        </div>

        <div className="crop-dialog-actions">
          <button type="button" className="secondary-button" onClick={onCancel} disabled={busy}>
            Vazgeç
          </button>
          <button type="button" className="primary-button" onClick={() => onApply(focus, zoom)} disabled={busy || !ready}>
            {busy ? "İşleniyor…" : "Fotoğrafı kullan"}
          </button>
        </div>
      </div>
    </div>
  );
}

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
  const [crop, setCrop] = useState<CropSource | null>(null);
  const uploaded = hasPortrait(photo);

  useEffect(
    () => () => {
      if (crop) URL.revokeObjectURL(crop.url);
    },
    [crop],
  );

  function prepare(file?: File) {
    if (!file) return;
    setError("");
    setCrop({ file, url: URL.createObjectURL(file) });
  }

  async function apply(focus: Focus, zoom: number) {
    if (!crop) return;
    setBusy(true);
    setError("");
    try {
      const { dataUrl } = await loadPortrait(crop.file, focus, zoom);
      onChange({ ...(photo ?? DEFAULT_PHOTO), dataUrl });
      setCrop(null);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Görsel yüklenemedi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <section className="photo-field">
        <div className="photo-preview" data-shape={photo?.shape ?? "circle"}>
          {uploaded ? (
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
              {uploaded ? "Fotoğrafı değiştir" : "Fotoğraf ekle"}
            </button>
            {uploaded && (
              <button type="button" className="danger-text small-button" onClick={() => onChange({ ...photo, dataUrl: null })}>
                Kaldır
              </button>
            )}
            <input
              ref={input}
              className="sr-only"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => {
                prepare(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
          </div>
          <p className="muted-copy">Yüklerken kadrajı ve yakınlığı seçebilirsin.</p>
          {error && <p className="status-banner error">{error}</p>}
        </div>
      </section>

      {crop && (
        <PhotoCropDialog
          source={crop}
          busy={busy}
          onCancel={() => setCrop(null)}
          onApply={(focus, zoom) => void apply(focus, zoom)}
        />
      )}
    </>
  );
}

function DetailHeading({ title, hint, onBack }: { title: string; hint: string; onBack: () => void }) {
  return (
    <div className="detail-heading">
      <button type="button" className="detail-back" onClick={onBack}>
        ← Tüm bölümler
      </button>
      <div>
        <h2>{title}</h2>
        <small>{hint}</small>
      </div>
    </div>
  );
}

export function HeaderPanel({
  document,
  view,
  onBack,
  onDocument,
  onHeader,
  onTheme,
}: {
  document: ResumeDocument;
  view: "document" | "header";
  onBack: () => void;
  onDocument: (patch: Partial<ResumeDocument>) => void;
  onHeader: (patch: Partial<HeaderSettings>) => void;
  onTheme: (patch: Partial<Theme>) => void;
}) {
  const { header, theme } = document;
  const portrait = hasPortrait(header.photo) ? header.photo : null;
  const [activeFieldId, setActiveFieldId] = useState<string | null>(null);
  const move = (from: number, to: number) => onHeader({ fields: moveItem(header.fields, from, to) });
  const { itemProps } = useDragSort(move);

  const patchField = (index: number, changes: Partial<ContactField>) =>
    onHeader({
      fields: header.fields.map((field, current) => (current === index ? { ...field, ...changes } : field)),
    });

  if (view === "document") {
    return (
      <div className="panel-stack">
        <section className="editor-card content-detail-card">
          <DetailHeading title="Belge ve hedef" hint="Yalnızca uygulama içinde görünür" onBack={onBack} />
          <div className="two-col">
            <Field label="Belge adı" value={document.title} onChange={(title) => onDocument({ title })} />
            <Field
              label="Hedef pozisyon"
              value={document.targetRole}
              placeholder="Yazılım Mühendisi"
              hint="ATS eşleşmesinde ve dosya adında kullanılır."
              onChange={(targetRole) => onDocument({ targetRole })}
            />
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="panel-stack">
      <section className="editor-card content-detail-card">
        <DetailHeading title="Kişisel bilgiler" hint="Başlık, fotoğraf ve iletişim" onBack={onBack} />

        <PhotoField photo={header.photo} onChange={(photo) => onHeader({ photo })} />

        <div className="two-col">
          <Field label="Ad soyad" value={header.fullName} onChange={(fullName) => onHeader({ fullName })} />
          <Field
            label="Ünvan"
            value={header.headline}
            placeholder="Full Stack Yazılım Mühendisi"
            onChange={(headline) => onHeader({ headline })}
          />
        </div>

        <div className="subsection-heading">
          <div>
            <h3>İletişim bilgileri</h3>
            <small>E-posta, telefon ve web bağlantıları otomatik tanınır.</small>
          </div>
          <button
            type="button"
            className="secondary-button"
            onClick={() => {
              const id = uid();
              onHeader({ fields: [...header.fields, { id, label: "", value: "", href: "", linkMode: "auto", visible: true }] });
              setActiveFieldId(id);
            }}
          >
            + Alan ekle
          </button>
        </div>

        <div className="contact-list">
          {header.fields.map((field, index) => {
            const active = activeFieldId === field.id;
            return (
              <article className="contact-card" key={field.id} data-active={active || undefined} data-hidden={!field.visible || undefined} {...itemProps(index)}>
                <span className="drag-handle" aria-hidden="true">⠿</span>
                <button type="button" className="contact-open" onClick={() => setActiveFieldId(active ? null : field.id)} aria-expanded={active}>
                  <strong>{field.label || "Adsız alan"}</strong>
                  <span>{field.value || "Henüz değer girilmedi"}</span>
                  <small>{contactLinkDescription(field)}</small>
                </button>
                <div className="block-row-actions">
                  <button type="button" aria-label={field.visible ? "Alanı gizle" : "Alanı göster"} onClick={() => patchField(index, { visible: !field.visible })}>
                    {field.visible ? "◉" : "○"}
                  </button>
                  <details className="block-menu">
                    <summary aria-label={`${field.label || "Adsız alan"} işlemleri`}>•••</summary>
                    <div className="block-menu-popover">
                      <button type="button" disabled={index === 0} onClick={() => move(index, index - 1)}>↑ Yukarı taşı</button>
                      <button type="button" disabled={index === header.fields.length - 1} onClick={() => move(index, index + 1)}>↓ Aşağı taşı</button>
                      <button
                        type="button"
                        className="danger-text"
                        onClick={() => {
                          onHeader({ fields: header.fields.filter((current) => current.id !== field.id) });
                          if (active) setActiveFieldId(null);
                        }}
                      >
                        ✕ Sil
                      </button>
                    </div>
                  </details>
                </div>

                {active && (
                  <div className="contact-editor">
                    <div className="two-col">
                      <Field label="Alan adı" value={field.label} onChange={(label) => patchField(index, { label })} />
                      <Field label="Değer" value={field.value} onChange={(value) => patchField(index, { value })} />
                    </div>
                    <Choice
                      label="Tıklanabilir bağlantı"
                      value={contactLinkMode(field)}
                      options={[
                        { value: "auto", label: "Otomatik" },
                        { value: "none", label: "Kapalı" },
                        { value: "custom", label: "Özel" },
                      ]}
                      onChange={(linkMode) => patchField(index, { linkMode })}
                    />
                    {contactLinkMode(field) === "custom" && (
                      <Field
                        label="Özel bağlantı"
                        value={field.href}
                        placeholder="profil.example.com"
                        hint="mailto: veya https:// yazmak zorunda değilsin."
                        onChange={(href) => patchField(index, { href })}
                      />
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>

        <details className="advanced-settings header-settings">
          <summary>
            <span>Başlık görünümü</span>
            <small>Hizalama, ayraç ve fotoğraf yerleşimi</small>
          </summary>
          <div className="header-settings-content">
            <div className="two-col">
              <Choice
                label="Hizalama"
                value={header.align}
                options={[{ value: "left", label: "Sola" }, { value: "center", label: "Ortaya" }]}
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
              <Choice
                label="İletişim düzeni"
                value={theme.contactLayout}
                options={[{ value: "inline", label: "Yan yana" }, { value: "stacked", label: "Alt alta" }]}
                onChange={(contactLayout) => onTheme({ contactLayout })}
              />
              {theme.contactLayout === "inline" && (
                <Choice
                  label="Alan ayracı"
                  value={header.separator}
                  options={[
                    { value: "·", label: "·" },
                    { value: "|", label: "|" },
                    { value: "•", label: "•" },
                    { value: "—", label: "—" },
                    { value: "", label: "Yok" },
                  ]}
                  onChange={(separator) => onHeader({ separator })}
                />
              )}
              <div className="field">
                <span>Seçenekler</span>
                <Toggle label="Ünvanı göster" checked={header.showHeadline} onChange={(showHeadline) => onHeader({ showHeadline })} />
              </div>
            </div>

            {portrait && (
              <div className="two-col photo-layout-settings">
                <Choice
                  label="Fotoğraf şekli"
                  value={portrait.shape}
                  options={[
                    { value: "circle", label: "Daire" },
                    { value: "rounded", label: "Yuvarlak" },
                    { value: "square", label: "Kare" },
                  ]}
                  onChange={(shape) => onHeader({ photo: { ...portrait, shape } })}
                />
                <Choice
                  label="Fotoğraf konumu"
                  value={portrait.position}
                  options={[{ value: "left", label: "Solda" }, { value: "right", label: "Sağda" }]}
                  onChange={(position) => onHeader({ photo: { ...portrait, position } })}
                />
                <Slider
                  label="Fotoğraf boyutu"
                  min={15}
                  max={45}
                  step={1}
                  value={portrait.size}
                  format={(value) => `${value} mm`}
                  onChange={(size) => onHeader({ photo: { ...portrait, size } })}
                />
              </div>
            )}
          </div>
        </details>
      </section>
    </div>
  );
}
