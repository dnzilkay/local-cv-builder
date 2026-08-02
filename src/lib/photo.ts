import { PHOTO_MAX_BYTES } from "@/lib/resume-schema";

/** Kırpılmış portrenin kenar uzunluğu (piksel). 300 dpi baskıda 45 mm'yi rahat karşılar. */
const OUTPUT_SIZE = 600;
const QUALITY = 0.85;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];
const MAX_INPUT_BYTES = 12 * 1024 * 1024;

export type PhotoLoadResult = {
  dataUrl: string;
  bytes: number;
};

/**
 * Seçilen görseli kareye kırpıp yeniden boyutlandırır ve JPEG'e çevirir.
 *
 * Bu adım isteğe bağlı bir iyileştirme değil: telefondan gelen bir fotoğraf birkaç
 * megabayt olur ve belge JSON'una gömüldüğünde IndexedDB kaydını gereksiz
 * yere şişirirdi. Kırpma merkezden yapılır; kullanıcı çerçeveyi editörden kaydırabilir.
 */
export async function loadPortrait(
  file: File,
  focus = { x: 0.5, y: 0.5 },
  zoom = 1,
): Promise<PhotoLoadResult> {
  if (!ACCEPTED.includes(file.type)) {
    throw new Error("Yalnızca JPEG, PNG veya WebP görseller kullanılabilir.");
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error("Görsel çok büyük (en fazla 12 MB).");
  }

  const bitmap = await createImageBitmap(file);
  try {
    const safeZoom = Math.min(Math.max(zoom, 1), 3);
    const side = Math.min(bitmap.width, bitmap.height) / safeZoom;
    // Odak noktası kareyi görselin içinde tutacak şekilde sınırlanır.
    const maxLeft = bitmap.width - side;
    const maxTop = bitmap.height - side;
    const left = Math.min(Math.max(bitmap.width * focus.x - side / 2, 0), maxLeft);
    const top = Math.min(Math.max(bitmap.height * focus.y - side / 2, 0), maxTop);

    const canvas = document.createElement("canvas");
    canvas.width = OUTPUT_SIZE;
    canvas.height = OUTPUT_SIZE;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Tarayıcı görsel işlemeyi desteklemiyor.");
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, left, top, side, side, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

    const dataUrl = canvas.toDataURL("image/jpeg", QUALITY);
    const bytes = dataUrl.length;
    if (bytes > PHOTO_MAX_BYTES) {
      throw new Error("Görsel sıkıştırıldıktan sonra bile çok büyük; daha küçük bir dosya deneyin.");
    }
    return { dataUrl, bytes };
  } finally {
    bitmap.close();
  }
}

/** PDF'e gömerken ham baytlara ve biçime ihtiyaç duyulur. */
export function decodeDataUrl(dataUrl: string): { bytes: Uint8Array; mime: string } {
  const match = dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
  if (!match) throw new Error("Portre verisi okunamadı.");
  const binary = atob(match[2]);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return { bytes, mime: match[1] };
}
