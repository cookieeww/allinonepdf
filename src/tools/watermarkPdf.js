import { degrees, PDFDocument, StandardFonts, rgb } from 'pdf-lib'

function hexToRgb(hex) {
  const normalized = hex.replace('#', '')
  const full = normalized.length === 3
    ? normalized
        .split('')
        .map((value) => value + value)
        .join('')
    : normalized

  return rgb(
    parseInt(full.slice(0, 2), 16) / 255,
    parseInt(full.slice(2, 4), 16) / 255,
    parseInt(full.slice(4, 6), 16) / 255,
  )
}

function getPosition(position, width, height, contentWidth, contentHeight, margin = 36) {
  switch (position) {
    case 'top-left':
      return { x: margin, y: height - margin - contentHeight }
    case 'top-right':
      return { x: width - margin - contentWidth, y: height - margin - contentHeight }
    case 'bottom-left':
      return { x: margin, y: margin }
    case 'bottom-right':
    default:
      return { x: width - margin - contentWidth, y: margin }
  }
}

export async function watermarkPdf({
  file,
  mode,
  text,
  fontSize,
  opacity,
  color,
  position,
  imageFile,
}) {
  if (!file) {
    throw new Error('Select a PDF file before adding a watermark.')
  }

  const sourceBytes = await file.arrayBuffer()
  const pdfDoc = await PDFDocument.load(sourceBytes)
  const pages = pdfDoc.getPages()

  if (mode === 'text') {
    if (!text?.trim()) {
      throw new Error('Enter watermark text to continue.')
    }

    const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold)
    const size = Number(fontSize)
    const ink = hexToRgb(color)

    pages.forEach((page) => {
      const { width, height } = page.getSize()
      const textWidth = font.widthOfTextAtSize(text, size)
      const textHeight = size

      if (position === 'center-diagonal') {
        page.drawText(text, {
          x: (width - textWidth) / 2,
          y: (height - textHeight) / 2,
          size,
          font,
          color: ink,
          opacity: Number(opacity),
          rotate: degrees(-45),
        })
        return
      }

      page.drawText(text, {
        ...getPosition(position, width, height, textWidth, textHeight),
        size,
        font,
        color: ink,
        opacity: Number(opacity),
      })
    })
  } else {
    if (!imageFile) {
      throw new Error('Upload a watermark image to continue.')
    }

    const imageBytes = await imageFile.arrayBuffer()
    const image = imageFile.type === 'image/png' || /\.png$/i.test(imageFile.name)
      ? await pdfDoc.embedPng(imageBytes)
      : await pdfDoc.embedJpg(imageBytes)

    pages.forEach((page) => {
      const { width, height } = page.getSize()
      const scale = Math.min((width * 0.42) / image.width, (height * 0.42) / image.height)
      const drawWidth = image.width * scale
      const drawHeight = image.height * scale

      if (position === 'center-diagonal') {
        page.drawImage(image, {
          x: (width - drawWidth) / 2,
          y: (height - drawHeight) / 2,
          width: drawWidth,
          height: drawHeight,
          opacity: Number(opacity),
          rotate: degrees(-45),
        })
        return
      }

      page.drawImage(image, {
        ...getPosition(position, width, height, drawWidth, drawHeight),
        width: drawWidth,
        height: drawHeight,
        opacity: Number(opacity),
      })
    })
  }

  const bytes = await pdfDoc.save()

  return {
    bytes,
    filename: 'watermarked.pdf',
    mimeType: 'application/pdf',
    pageCount: pdfDoc.getPageCount(),
  }
}
