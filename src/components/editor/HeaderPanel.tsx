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
  type Locale,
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
  locale,
  onCancel,
  onApply,
}: {
  source: CropSource;
  busy: boolean;
  locale: Locale;
  onCancel: () => void;
  onApply: (focus: Focus, zoom: number) => void;
}) {
  const text = headerText[locale];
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
            <h2 id="crop-dialog-title">{text.adjustPhoto}</h2>
            <p>{text.chooseCrop}</p>
          </div>
          <button type="button" className="icon-button" onClick={onCancel} aria-label={text.closeWindow}>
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
            aria-label={text.cropAreaLabel}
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
          <p id="crop-gesture-help">{text.cropHelp}</p>
          <span>{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            className="link-button"
            onClick={() => {
              changeFocus({ x: 0.5, y: 0.5 });
              changeZoom(1);
            }}
          >
            {text.reset}
          </button>
        </div>

        <div className="crop-dialog-actions">
          <button type="button" className="secondary-button" onClick={onCancel} disabled={busy}>
            {text.cancel}
          </button>
          <button type="button" className="primary-button" onClick={() => onApply(focus, zoom)} disabled={busy || !ready}>
            {busy ? text.processing : text.usePhoto}
          </button>
        </div>
      </div>
    </div>
  );
}

function PhotoField({
  photo,
  locale,
  onChange,
}: {
  photo: HeaderPhoto | null;
  locale: Locale;
  onChange: (photo: HeaderPhoto | null) => void;
}) {
  const text = headerText[locale];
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
      setError(locale === "tr" && failure instanceof Error ? failure.message : text.imageFailed);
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
            <img src={photo.dataUrl} alt={text.uploadedPortrait} />
          ) : (
            <span aria-hidden="true">◍</span>
          )}
        </div>

        <div className="photo-controls">
          <div className="inline-actions">
            <button type="button" className="secondary-button" onClick={() => input.current?.click()} disabled={busy}>
              {uploaded ? text.changePhoto : text.addPhoto}
            </button>
            {uploaded && (
              <button type="button" className="danger-text small-button" onClick={() => onChange({ ...photo, dataUrl: null })}>
                {text.remove}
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
          <p className="muted-copy">{text.uploadHint}</p>
          {error && <p className="status-banner error">{error}</p>}
        </div>
      </section>

      {crop && (
        <PhotoCropDialog
          source={crop}
          busy={busy}
          locale={locale}
          onCancel={() => setCrop(null)}
          onApply={(focus, zoom) => void apply(focus, zoom)}
        />
      )}
    </>
  );
}

function DetailHeading({ title, hint, backLabel, onBack }: { title: string; hint: string; backLabel: string; onBack: () => void }) {
  return (
    <div className="detail-heading">
      <button type="button" className="detail-back" onClick={onBack}>
        ← {backLabel}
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
  const text = headerText[document.locale];
  const portrait = hasPortrait(header.photo) ? header.photo : null;
  const [activeFieldId, setActiveFieldId] = useState<string | null>(null);
  const move = (from: number, to: number) => onHeader({ fields: moveItem(header.fields, from, to) });
  const { itemProps, handleProps } = useDragSort(move);

  const patchField = (index: number, changes: Partial<ContactField>) =>
    onHeader({
      fields: header.fields.map((field, current) => (current === index ? { ...field, ...changes } : field)),
    });

  if (view === "document") {
    return (
      <div className="panel-stack">
        <section className="editor-card content-detail-card">
          <DetailHeading title={text.documentAndTarget} hint={text.appOnly} backLabel={text.allSections} onBack={onBack} />
          <div className="two-col">
            <Field label={text.documentName} value={document.title} onChange={(title) => onDocument({ title })} />
            <Field
              label={text.targetRole}
              value={document.targetRole}
              placeholder={text.targetRolePlaceholder}
              hint={text.targetRoleHint}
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
        <DetailHeading title={text.personalDetails} hint={text.headerPhotoContact} backLabel={text.allSections} onBack={onBack} />

        <PhotoField photo={header.photo} locale={document.locale} onChange={(photo) => onHeader({ photo })} />

        <div className="two-col">
          <Field label={text.fullName} value={header.fullName} onChange={(fullName) => onHeader({ fullName })} />
          <Field
            label={text.headline}
            value={header.headline}
            placeholder={text.headlinePlaceholder}
            onChange={(headline) => onHeader({ headline })}
          />
        </div>

        <div className="subsection-heading">
          <div>
            <h3>{text.contactDetails}</h3>
            <small>{text.contactHint}</small>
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
            + {text.addField}
          </button>
        </div>

        <div className="contact-list">
          {header.fields.map((field, index) => {
            const active = activeFieldId === field.id;
            return (
              <article className="contact-card" key={field.id} data-active={active || undefined} data-hidden={!field.visible || undefined} {...itemProps(index)}>
                <span className="drag-handle" aria-hidden="true" {...handleProps(index)}>⠿</span>
                <button type="button" className="contact-open" onClick={() => setActiveFieldId(active ? null : field.id)} aria-expanded={active}>
                  <strong>{field.label || text.untitledField}</strong>
                  <span>{field.value || text.noValue}</span>
                  <small>{contactLinkDescription(field, document.locale)}</small>
                </button>
                <div className="block-row-actions">
                  <button type="button" aria-label={field.visible ? text.hideField : text.showField} onClick={() => patchField(index, { visible: !field.visible })}>
                    {field.visible ? "◉" : "○"}
                  </button>
                  <details className="block-menu">
                    <summary aria-label={text.fieldActions(field.label || text.untitledField)}>•••</summary>
                    <div className="block-menu-popover">
                      <button type="button" disabled={index === 0} onClick={() => move(index, index - 1)}>↑ {text.moveUp}</button>
                      <button type="button" disabled={index === header.fields.length - 1} onClick={() => move(index, index + 1)}>↓ {text.moveDown}</button>
                      <button
                        type="button"
                        className="danger-text"
                        onClick={() => {
                          onHeader({ fields: header.fields.filter((current) => current.id !== field.id) });
                          if (active) setActiveFieldId(null);
                        }}
                      >
                        ✕ {text.delete}
                      </button>
                    </div>
                  </details>
                </div>

                {active && (
                  <div className="contact-editor">
                    <div className="two-col">
                      <Field label={text.fieldName} value={field.label} onChange={(label) => patchField(index, { label })} />
                      <Field label={text.value} value={field.value} onChange={(value) => patchField(index, { value })} />
                    </div>
                    <Choice
                      label={text.clickableLink}
                      value={contactLinkMode(field)}
                      options={[
                        { value: "auto", label: text.automatic },
                        { value: "none", label: text.disabled },
                        { value: "custom", label: text.custom },
                      ]}
                      onChange={(linkMode) => patchField(index, { linkMode })}
                    />
                    {contactLinkMode(field) === "custom" && (
                      <Field
                        label={text.customLink}
                        value={field.href}
                        placeholder="profil.example.com"
                        hint={text.customLinkHint}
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
            <span>{text.headerAppearance}</span>
            <small>{text.headerAppearanceHint}</small>
          </summary>
          <div className="header-settings-content">
            <div className="two-col">
              <Choice
                label={text.alignment}
                value={header.align}
                options={[{ value: "left", label: text.left }, { value: "center", label: text.center }]}
                onChange={(align) => onHeader({ align })}
              />
              <Slider
                label={text.nameSize}
                min={0}
                max={12}
                step={0.5}
                value={header.nameSizeDelta}
                format={(value) => `${(theme.baseFontSize + value).toFixed(1)} pt`}
                onChange={(nameSizeDelta) => onHeader({ nameSizeDelta })}
              />
              <Choice
                label={text.contactLayout}
                value={theme.contactLayout}
                options={[{ value: "inline", label: text.inline }, { value: "stacked", label: text.stacked }]}
                onChange={(contactLayout) => onTheme({ contactLayout })}
              />
              {theme.contactLayout === "inline" && (
                <Choice
                  label={text.fieldSeparator}
                  value={header.separator}
                  options={[
                    { value: "·", label: "·" },
                    { value: "|", label: "|" },
                    { value: "•", label: "•" },
                    { value: "—", label: "—" },
                    { value: "", label: text.none },
                  ]}
                  onChange={(separator) => onHeader({ separator })}
                />
              )}
              <div className="field">
                <span>{text.options}</span>
                <Toggle label={text.showHeadline} checked={header.showHeadline} onChange={(showHeadline) => onHeader({ showHeadline })} />
                <Toggle label={text.showContactIcons} checked={header.showContactIcons} onChange={(showContactIcons) => onHeader({ showContactIcons })} />
              </div>
            </div>

            {portrait && (
              <div className="two-col photo-layout-settings">
                <Choice
                  label={text.photoShape}
                  value={portrait.shape}
                  options={[
                    { value: "circle", label: text.circle },
                    { value: "rounded", label: text.rounded },
                    { value: "square", label: text.square },
                    { value: "portrait", label: text.portrait },
                    { value: "portrait-rounded", label: text.portraitRounded },
                  ]}
                  onChange={(shape) => onHeader({ photo: { ...portrait, shape } })}
                />
                <Choice
                  label={text.photoPosition}
                  value={portrait.position}
                  options={[
                    { value: "left", label: text.onLeft },
                    { value: "right", label: text.onRight },
                    { value: "side", label: text.inSidebar },
                  ]}
                  onChange={(position) => onHeader({ photo: { ...portrait, position } })}
                />
                <Slider
                  label={text.photoSize}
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

const headerText = {
  tr: {
    adjustPhoto: "Fotoğrafı ayarla", chooseCrop: "CV’de görünecek kare alanı belirle.", closeWindow: "Pencereyi kapat", cropAreaLabel: "Fotoğraf kırpma alanı. Fotoğrafı sürükleyin, tekerlekle yakınlaştırın.", cropHelp: "Sürükleyerek konumlandır · Tekerlekle veya iki parmakla yakınlaştır", reset: "Sıfırla", cancel: "Vazgeç", processing: "İşleniyor…", usePhoto: "Fotoğrafı kullan", imageFailed: "Görsel yüklenemedi.", uploadedPortrait: "Yüklenen portre", changePhoto: "Fotoğrafı değiştir", addPhoto: "Fotoğraf ekle", remove: "Kaldır", uploadHint: "Yüklerken kadrajı ve yakınlığı seçebilirsin.", documentAndTarget: "Belge ve hedef", appOnly: "Yalnızca uygulama içinde görünür", allSections: "Tüm bölümler", documentName: "Belge adı", targetRole: "Hedef pozisyon", targetRolePlaceholder: "Yazılım Mühendisi", targetRoleHint: "ATS eşleşmesinde ve dosya adında kullanılır.", personalDetails: "Kişisel bilgiler", headerPhotoContact: "Başlık, fotoğraf ve iletişim", fullName: "Ad soyad", headline: "Ünvan", headlinePlaceholder: "Full Stack Yazılım Mühendisi", contactDetails: "İletişim bilgileri", contactHint: "E-posta, telefon ve web bağlantıları otomatik tanınır.", addField: "Alan ekle", untitledField: "Adsız alan", noValue: "Henüz değer girilmedi", hideField: "Alanı gizle", showField: "Alanı göster", fieldActions: (name: string) => `${name} işlemleri`, moveUp: "Yukarı taşı", moveDown: "Aşağı taşı", delete: "Sil", fieldName: "Alan adı", value: "Değer", clickableLink: "Tıklanabilir bağlantı", automatic: "Otomatik", disabled: "Kapalı", custom: "Özel", customLink: "Özel bağlantı", customLinkHint: "mailto: veya https:// yazmak zorunda değilsin.", headerAppearance: "Başlık görünümü", headerAppearanceHint: "Hizalama, ayraç ve fotoğraf yerleşimi", alignment: "Hizalama", left: "Sola", center: "Ortaya", nameSize: "Ad boyutu", contactLayout: "İletişim düzeni", inline: "Yan yana", stacked: "Alt alta", fieldSeparator: "Alan ayracı", none: "Yok", options: "Seçenekler", showHeadline: "Ünvanı göster", showContactIcons: "İletişim ikonlarını göster", photoShape: "Fotoğraf şekli", circle: "Daire", rounded: "Yuvarlak", square: "Kare", photoPosition: "Fotoğraf konumu", onLeft: "Solda", onRight: "Sağda", photoSize: "Fotoğraf boyutu",
    portrait: "Dikey portre",
    portraitRounded: "Yuvarlatılmış portre",
    inSidebar: "Yan sütunda",
  },
  en: {
    adjustPhoto: "Adjust photo", chooseCrop: "Choose the square area shown on the resume.", closeWindow: "Close window", cropAreaLabel: "Photo crop area. Drag the photo and use the wheel to zoom.", cropHelp: "Drag to position · Use the wheel or pinch to zoom", reset: "Reset", cancel: "Cancel", processing: "Processing…", usePhoto: "Use photo", imageFailed: "The image could not be loaded.", uploadedPortrait: "Uploaded portrait", changePhoto: "Change photo", addPhoto: "Add photo", remove: "Remove", uploadHint: "Choose the crop and zoom while uploading.", documentAndTarget: "Document and target", appOnly: "Only visible inside the app", allSections: "All sections", documentName: "Document name", targetRole: "Target role", targetRolePlaceholder: "Software Engineer", targetRoleHint: "Used for ATS matching and the filename.", personalDetails: "Personal details", headerPhotoContact: "Heading, photo and contact information", fullName: "Full name", headline: "Headline", headlinePlaceholder: "Full Stack Software Engineer", contactDetails: "Contact details", contactHint: "Email, phone and web addresses are detected automatically.", addField: "Add field", untitledField: "Untitled field", noValue: "No value entered yet", hideField: "Hide field", showField: "Show field", fieldActions: (name: string) => `${name} actions`, moveUp: "Move up", moveDown: "Move down", delete: "Delete", fieldName: "Field name", value: "Value", clickableLink: "Clickable link", automatic: "Automatic", disabled: "Disabled", custom: "Custom", customLink: "Custom link", customLinkHint: "You do not need to type mailto: or https://.", headerAppearance: "Header appearance", headerAppearanceHint: "Alignment, separator and photo placement", alignment: "Alignment", left: "Left", center: "Center", nameSize: "Name size", contactLayout: "Contact layout", inline: "Inline", stacked: "Stacked", fieldSeparator: "Field separator", none: "None", options: "Options", showHeadline: "Show headline", showContactIcons: "Show contact icons", photoShape: "Photo shape", circle: "Circle", rounded: "Rounded", square: "Square", photoPosition: "Photo position", onLeft: "Left", onRight: "Right", photoSize: "Photo size",
    portrait: "Portrait",
    portraitRounded: "Rounded portrait",
    inSidebar: "In sidebar",
  },
} as const;
