export async function pdfToPpt(fileBytes, filename) {
  const { getDocument, GlobalWorkerOptions } = await import('pdfjs-dist')
  const PptxGenJS = (await import('pptxgenjs')).default

  GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url,
  ).toString()

  const loadingTask = getDocument({ data: fileBytes })
  const pdfDoc = await loadingTask.promise
  const numPages = pdfDoc.numPages

  const pptx = new PptxGenJS()
  pptx.layout = 'LAYOUT_WIDE'

  for (let i = 1; i <= numPages; i += 1) {
    const page = await pdfDoc.getPage(i)
    const viewport = page.getViewport({ scale: 2.0 })
    const canvas = document.createElement('canvas')
    canvas.width = viewport.width
    canvas.height = viewport.height
    const ctx = canvas.getContext('2d')
    await page.render({ canvasContext: ctx, viewport }).promise
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9)

    const slide = pptx.addSlide()
    slide.addImage({ data: dataUrl, x: 0, y: 0, w: 13.333, h: 7.5 })
  }

  const outName = filename.replace(/\.pdf$/i, '') + '.pptx'
  await pptx.writeFile({ fileName: outName })
}
