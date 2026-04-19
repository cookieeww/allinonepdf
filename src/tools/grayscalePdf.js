export async function grayscalePdf(fileBytes) {
  const { getDocument, GlobalWorkerOptions } = await import('pdfjs-dist')
  const { PDFDocument } = await import('pdf-lib')
  const { saveAs } = await import('file-saver')

  GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url,
  ).toString()

  const loadingTask = getDocument({ data: fileBytes })
  const pdfDoc = await loadingTask.promise
  const numPages = pdfDoc.numPages
  const newPdf = await PDFDocument.create()

  for (let i = 1; i <= numPages; i += 1) {
    const page = await pdfDoc.getPage(i)
    const viewport = page.getViewport({ scale: 2.0 })
    const canvas = document.createElement('canvas')
    canvas.width = viewport.width
    canvas.height = viewport.height
    const ctx = canvas.getContext('2d')
    await page.render({ canvasContext: ctx, viewport }).promise

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const { data } = imageData
    for (let j = 0; j < data.length; j += 4) {
      const avg = 0.299 * data[j] + 0.587 * data[j + 1] + 0.114 * data[j + 2]
      data[j] = avg
      data[j + 1] = avg
      data[j + 2] = avg
    }
    ctx.putImageData(imageData, 0, 0)

    const imgBytes = await fetch(canvas.toDataURL('image/png')).then((response) => response.arrayBuffer())
    const img = await newPdf.embedPng(imgBytes)
    const newPage = newPdf.addPage([viewport.width, viewport.height])
    newPage.drawImage(img, { x: 0, y: 0, width: viewport.width, height: viewport.height })
  }

  const output = await newPdf.save()
  saveAs(new Blob([output], { type: 'application/pdf' }), 'grayscale.pdf')
}
