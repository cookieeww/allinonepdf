import { PDFDocument } from 'pdf-lib'

export async function repairPdf({ file }) {
  if (!file) {
    throw new Error('Select a PDF file to repair.')
  }

  try {
    const bytes = await file.arrayBuffer()
    const pdfDoc = await PDFDocument.load(bytes, {
      ignoreEncryption: true,
      updateMetadata: false,
    })
    const outputBytes = await pdfDoc.save()
    const pageCount = pdfDoc.getPageCount()

    return {
      bytes: outputBytes,
      filename: 'repaired.pdf',
      mimeType: 'application/pdf',
      pageCount,
      message: `${pageCount} pages recovered successfully`,
    }
  } catch {
    throw new Error('File is too corrupted to repair')
  }
}
