import { saveAs } from 'file-saver'
import { PDFDocument } from 'pdf-lib'

export async function saveOrganisedPdf(originalBytes, pageOrder) {
  const safeCopy = new Uint8Array(originalBytes).buffer
  const sourcePdf = await PDFDocument.load(safeCopy)
  const outputPdf = await PDFDocument.create()
  const copiedPages = await outputPdf.copyPages(sourcePdf, pageOrder)
  copiedPages.forEach((page) => outputPdf.addPage(page))

  const bytes = await outputPdf.save()
  saveAs(new Blob([bytes], { type: 'application/pdf' }), 'organised.pdf')
}

export async function extractSelectedPdf(originalBytes, selectedIndices) {
  if (!selectedIndices.length) {
    throw new Error('Select at least one page to extract.')
  }

  const safeCopy = new Uint8Array(originalBytes).buffer
  const sourcePdf = await PDFDocument.load(safeCopy)
  const outputPdf = await PDFDocument.create()
  const copiedPages = await outputPdf.copyPages(sourcePdf, selectedIndices)
  copiedPages.forEach((page) => outputPdf.addPage(page))

  const bytes = await outputPdf.save()
  saveAs(new Blob([bytes], { type: 'application/pdf' }), 'extracted.pdf')
}
