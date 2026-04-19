export async function cropPdf(fileBytes, margins, applyToAll, selectedPage) {
  const { PDFDocument } = await import('pdf-lib')
  const { saveAs } = await import('file-saver')

  const pdfDoc = await PDFDocument.load(fileBytes)
  const pages = applyToAll ? pdfDoc.getPages() : [pdfDoc.getPage(selectedPage)]

  const mmToPt = (mm) => mm * 2.83465

  pages.forEach((page) => {
    const { width, height } = page.getSize()
    page.setCropBox(
      mmToPt(margins.left),
      mmToPt(margins.bottom),
      width - mmToPt(margins.left + margins.right),
      height - mmToPt(margins.top + margins.bottom),
    )
  })

  const output = await pdfDoc.save()
  saveAs(new Blob([output], { type: 'application/pdf' }), 'cropped.pdf')
}
