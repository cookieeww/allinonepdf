import { PDFDocument } from 'pdf-lib'
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'

if (typeof window !== 'undefined' && !GlobalWorkerOptions.workerPort) {
  GlobalWorkerOptions.workerPort = new Worker(
    new URL('pdfjs-dist/build/pdf.worker.mjs', import.meta.url),
    { type: 'module' },
  )
}

function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Unable to flatten that page.'))
        return
      }

      resolve(blob)
    }, 'image/png')
  })
}

export async function flattenPdf({ file }) {
  if (!file) {
    throw new Error('Select a PDF file to flatten.')
  }

  const data = new Uint8Array(await file.arrayBuffer())
  const sourcePdf = await getDocument({ data }).promise
  const outputPdf = await PDFDocument.create()

  for (let pageNumber = 1; pageNumber <= sourcePdf.numPages; pageNumber += 1) {
    const page = await sourcePdf.getPage(pageNumber)
    const viewport = page.getViewport({ scale: 2 })
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')

    canvas.width = Math.ceil(viewport.width)
    canvas.height = Math.ceil(viewport.height)

    await page.render({ canvasContext: context, viewport }).promise
    const blob = await canvasToBlob(canvas)
    const image = await outputPdf.embedPng(await blob.arrayBuffer())
    const outputPage = outputPdf.addPage([viewport.width, viewport.height])

    outputPage.drawImage(image, {
      x: 0,
      y: 0,
      width: viewport.width,
      height: viewport.height,
    })
  }

  const bytes = await outputPdf.save()

  return {
    bytes,
    filename: 'flattened.pdf',
    mimeType: 'application/pdf',
    pageCount: outputPdf.getPageCount(),
  }
}
