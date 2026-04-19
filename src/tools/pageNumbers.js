import fontkit from '@pdf-lib/fontkit'
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'

function baseName(filename) {
  return filename.replace(/\.pdf$/i, '')
}

function positionCoordinates(position, pageWidth, pageHeight, textWidth, fontSize, margin) {
  const bottomY = margin
  const topY = pageHeight - margin - fontSize
  const centerX = (pageWidth - textWidth) / 2
  const leftX = margin
  const rightX = pageWidth - margin - textWidth

  switch (position) {
    case 'top-left':
      return { x: leftX, y: topY }
    case 'top-center':
      return { x: centerX, y: topY }
    case 'top-right':
      return { x: rightX, y: topY }
    case 'bottom-left':
      return { x: leftX, y: bottomY }
    case 'bottom-right':
      return { x: rightX, y: bottomY }
    case 'bottom-center':
    default:
      return { x: centerX, y: bottomY }
  }
}

export async function addPageNumbers({ file, startNumber, position, prefix }) {
  if (!file) {
    throw new Error('Select a PDF file before adding page numbers.')
  }

  const sourceBytes = await file.arrayBuffer()
  const pdfDoc = await PDFDocument.load(sourceBytes)
  pdfDoc.registerFontkit(fontkit)
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
  const pages = pdfDoc.getPages()
  const initialNumber = Number(startNumber || 1)
  const safePrefix = prefix || ''

  pages.forEach((page, index) => {
    const label = `${safePrefix}${initialNumber + index}`
    const fontSize = 12
    const textWidth = font.widthOfTextAtSize(label, fontSize)
    const { width, height } = page.getSize()
    const { x, y } = positionCoordinates(position, width, height, textWidth, fontSize, 28)

    page.drawText(label, {
      x,
      y,
      size: fontSize,
      font,
      color: rgb(0.1, 0.1, 0.1),
      opacity: 0.8,
    })
  })

  const bytes = await pdfDoc.save()

  return {
    bytes,
    filename: `${baseName(file.name)}-numbered.pdf`,
    mimeType: 'application/pdf',
    pageCount: pdfDoc.getPageCount(),
  }
}
