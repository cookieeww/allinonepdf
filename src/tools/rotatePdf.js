import { degrees, PDFDocument } from 'pdf-lib'

function baseName(filename) {
  return filename.replace(/\.pdf$/i, '')
}

function parsePages(pageText, totalPages) {
  if (!pageText || pageText.trim().toLowerCase() === 'all') {
    return Array.from({ length: totalPages }, (_, index) => index)
  }

  const pages = new Set()
  const tokens = pageText
    .split(',')
    .map((token) => token.trim())
    .filter(Boolean)

  if (!tokens.length) {
    throw new Error('Enter pages like "all", "1,3,5" or "2-4".')
  }

  for (const token of tokens) {
    const rangeMatch = /^(\d+)\s*-\s*(\d+)$/u.exec(token)
    if (rangeMatch) {
      const start = Number(rangeMatch[1])
      const end = Number(rangeMatch[2])

      if (start < 1 || end > totalPages || start > end) {
        throw new Error(`Invalid page range "${token}".`)
      }

      for (let page = start; page <= end; page += 1) {
        pages.add(page - 1)
      }
      continue
    }

    const page = Number(token)
    if (!Number.isInteger(page) || page < 1 || page > totalPages) {
      throw new Error(`Invalid page "${token}".`)
    }
    pages.add(page - 1)
  }

  return [...pages]
}

export async function rotatePdf({ file, angle, pageText }) {
  if (!file) {
    throw new Error('Select a PDF file to rotate.')
  }

  const sourceBytes = await file.arrayBuffer()
  const pdfDoc = await PDFDocument.load(sourceBytes)
  const pages = pdfDoc.getPages()
  const selectedPages = parsePages(pageText, pages.length)

  selectedPages.forEach((pageIndex) => {
    pages[pageIndex].setRotation(degrees(Number(angle)))
  })

  const bytes = await pdfDoc.save()

  return {
    bytes,
    filename: `${baseName(file.name)}-rotated.pdf`,
    mimeType: 'application/pdf',
    pageCount: pdfDoc.getPageCount(),
  }
}
