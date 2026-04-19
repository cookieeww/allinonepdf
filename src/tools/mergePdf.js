import { PDFDocument } from 'pdf-lib'

function baseName(filename) {
  return filename.replace(/\.pdf$/i, '')
}

export async function mergePdf({ files }) {
  if (!files || files.length < 2) {
    throw new Error('Select at least two PDF files to merge.')
  }

  const mergedPdf = await PDFDocument.create()

  for (const file of files) {
    const bytes = await file.arrayBuffer()
    const sourcePdf = await PDFDocument.load(bytes)
    const copiedPages = await mergedPdf.copyPages(sourcePdf, sourcePdf.getPageIndices())
    copiedPages.forEach((page) => mergedPdf.addPage(page))
  }

  const mergedBytes = await mergedPdf.save()
  const firstFile = files[0]

  return {
    bytes: mergedBytes,
    filename: `${baseName(firstFile.name)}-merged.pdf`,
    mimeType: 'application/pdf',
    pageCount: mergedPdf.getPageCount(),
  }
}
