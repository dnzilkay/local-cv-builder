import { readFile } from "node:fs/promises";
import { getDocument, OPS } from "pdfjs-dist/legacy/build/pdf.mjs";

export type PathBox = {
  /** Sayfa genişliğine oranlanmış kenarlar; 0 sol/alt, 1 sağ/üst. */
  left: number;
  bottom: number;
  right: number;
  top: number;
};

type Matrix = [number, number, number, number, number, number];

const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];

/** `m` dönüşümünü `n` üzerine uygular (PDF sırası: önce m, sonra n). */
function multiply(m: Matrix, n: Matrix): Matrix {
  return [
    m[0] * n[0] + m[1] * n[2],
    m[0] * n[1] + m[1] * n[3],
    m[2] * n[0] + m[3] * n[2],
    m[2] * n[1] + m[3] * n[3],
    m[4] * n[0] + m[5] * n[2] + n[4],
    m[4] * n[1] + m[5] * n[3] + n[5],
  ];
}

/**
 * PDF'in ilk sayfasındaki çizim yollarını sayfa koordinatlarında verir.
 *
 * pdf.js her yolun sınırlarını **dönüşümden önce**, yani yolun kendi yerel
 * ekseninde raporlar; ölçek ve konum ayrı `transform` komutlarıyla uygulanır.
 * Ham sınırları okumak, ölçeklenmiş her çizimi yanlış yerde göstereceği için
 * burada geçerli dönüşüm matrisi izlenir ve sınırlar ona göre çevrilir.
 */
export async function readPagePaths(pdfPath: string) {
  const loadingTask = getDocument({ data: new Uint8Array(await readFile(pdfPath)) });
  const pdf = await loadingTask.promise;
  try {
    const page = await pdf.getPage(1);
    const [, , width, height] = page.view;
    const operators = await page.getOperatorList();

    const boxes: PathBox[] = [];
    const stack: Matrix[] = [];
    let matrix: Matrix = IDENTITY;

    for (let index = 0; index < operators.fnArray.length; index += 1) {
      const fn = operators.fnArray[index];
      if (fn === OPS.save) stack.push(matrix);
      else if (fn === OPS.restore) matrix = stack.pop() ?? IDENTITY;
      else if (fn === OPS.transform) matrix = multiply(operators.argsArray[index] as Matrix, matrix);
      else if (fn === OPS.constructPath) {
        const bounds = operators.argsArray[index][2] as Record<number, number>;
        const project = (x: number, y: number) => [
          matrix[0] * x + matrix[2] * y + matrix[4],
          matrix[1] * x + matrix[3] * y + matrix[5],
        ];
        const [x0, y0] = project(bounds[0], bounds[1]);
        const [x1, y1] = project(bounds[2], bounds[3]);
        boxes.push({
          left: Math.min(x0, x1) / width,
          right: Math.max(x0, x1) / width,
          bottom: Math.min(y0, y1) / height,
          top: Math.max(y0, y1) / height,
        });
      }
    }
    return boxes;
  } finally {
    await loadingTask.destroy();
  }
}
