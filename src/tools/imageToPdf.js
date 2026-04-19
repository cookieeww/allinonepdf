import { PDFDocument } from 'pdf-lib'

const POINTS_PER_MM = 72 / 25.4

const PAGE_SIZES = {
  A4: { width: 595.28, height: 841.89 },
  Letter: { width: 612, height: 792 },
}

function isPng(file) {
  return file.type === 'image/png' || /\.png$/i.test(file.name)
}

export async function imageToPdf({ files, pageSize, margin }) {
  if (!files || !files.length) {
    throw new Error('Select one or more images to convert.')
  }

  const pdfDoc = await PDFDocument.create()
  const marginPoints = Number(margin) * POINTS_PER_MM

  for (const file of files) {
    const bytes = await file.arrayBuffer()
    const image = isPng(file) ? await pdfDoc.embedPng(bytes) : await pdfDoc.embedJpg(bytes)

    let pageWidth
    let pageHeight

    if (pageSize === 'fit') {
      pageWidth = image.width + marginPoints * 2
      pageHeight = image.height + marginPoints * 2
    } else {
      pageWidth = PAGE_SIZES[pageSize].width
      pageHeight = PAGE_SIZES[pageSize].height
    }

    const page = pdfDoc.addPage([pageWidth, pageHeight])
    const maxWidth = pageWidth - marginPoints * 2
    const maxHeight = pageHeight - marginPoints * 2
    const scale = Math.min(maxWidth / image.width, maxHeight / image.height)
    const drawWidth = image.width * scale
    const drawHeight = image.height * scale

    page.drawImage(image, {
      x: (pageWidth - drawWidth) / 2,
      y: (pageHeight - drawHeight) / 2,
      width: drawWidth,
      height: drawHeight,
    })
  }

  const bytes = await pdfDoc.save()

  return {
    bytes,
    filename: 'images.pdf',
    mimeType: 'application/pdf',
    pageCount: pdfDoc.getPageCount(),
  }
}
