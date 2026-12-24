/** Twice the widest place a receipt is shown at, so it stays sharp on any screen. */
const WIDTH = 1120;

/**
 * Draws the first page of a PDF. The browser's own viewer puts a dark frame and its own scrollbar around the page and
 * is missing on phones. The library is large, so it is loaded only when a receipt is opened.
 */
export async function drawPdf(content: Blob): Promise<HTMLCanvasElement> {
  const [pdfjs, { default: PdfWorker }] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?worker'),
  ]);
  pdfjs.GlobalWorkerOptions.workerPort ??= new PdfWorker();

  const loading = pdfjs.getDocument({ data: await content.arrayBuffer() });
  try {
    const page = await (await loading.promise).getPage(1);
    const viewport = page.getViewport({ scale: WIDTH / page.getViewport({ scale: 1 }).width });
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    await page.render({ canvas, viewport }).promise;
    return canvas;
  } finally {
    void loading.destroy();
  }
}
