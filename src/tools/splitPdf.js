import JSZip from 'jszip'
import { PDFDocument } from 'pdf-lib'

function baseName(filename) {
  return filename.replace(/\.pdf$/i, '')
}

function parseSegment(token, totalPages) {
  const trimmed = token.trim()

  if (!trimmed) {
    return null
  }

  const rangeMatch = /^(\d+)\s*-\s*(\d+)$/u.exec(trimmed)
  if (rangeMatch) {
    const start = Number(rangeMatch[1])
    const end = Number(rangeMatch[2])

    if (start < 1 || end < 1 || start > totalPages || end > totalPages || start > end) {
      throw new Error(`Invalid page range "${trimmed}".`)
    }

    return {
      label: `${start}-${end}`,
      pageIndices: Array.from({ length: end - start + 1 }, (_, index) => start - 1 + index),
    }
  }

  const singleMatch = /^(\d+)$/u.exec(trimmed)
  if (singleMatch) {
    const page = Number(singleMatch[1])
    if (page < 1 || page > totalPages) {
      throw new Error(`Page "${trimmed}" is outside the document range.`)
    }

    return {
      label: `${page}`,
      pageIndices: [page - 1],
    }
  }

  throw new Error(`Could not understand "${trimmed}". Use formats like 1-3, 6, 8-10.`)
}

function parseSegments(rangeText, totalPages) {
  const tokens = rangeText
    .split(',')
    .map((token) => token.trim())
    .filter(Boolean)

  if (!tokens.length) {
    throw new Error('Enter one or more page ranges, for example 1-3, 4-6.')
  }

  return tokens.map((token) => parseSegment(token, totalPages))
}

async function createPdfFromIndices(sourcePdf, pageIndices) {
  const outputPdf = await PDFDocument.create()
  const pages = await outputPdf.copyPages(sourcePdf, pageIndices)
  pages.forEach((page) => outputPdf.addPage(page))
  return outputPdf.save()
}

export async function splitPdf({ file, mode, rangeText }) {
  if (!file) {
    throw new Error('Select a PDF file to split.')
  }

  const sourceBytes = await file.arrayBuffer()
  const sourcePdf = await PDFDocument.load(sourceBytes)
  const totalPages = sourcePdf.getPageCount()
  const sourceName = baseName(file.name)

  if (mode === 'all-pages') {
    const zip = new JSZip()

    for (let index = 0; index < totalPages; index += 1) {
      const partBytes = await createPdfFromIndices(sourcePdf, [index])
      zip.file(`${sourceName}-page-${index + 1}.pdf`, partBytes)
    }

    const zipBytes = await zip.generateAsync({ type: 'uint8array' })

    return {
      bytes: zipBytes,
      filename: `${sourceName}-split.zip`,
      mimeType: 'application/zip',
      pageCount: totalPages,
    }
  }

  const segments = parseSegments(rangeText, totalPages)

  if (segments.length === 1) {
    const [segment] = segments
    const bytes = await createPdfFromIndices(sourcePdf, segment.pageIndices)

    return {
      bytes,
      filename: `${sourceName}-pages-${segment.label}.pdf`,
      mimeType: 'application/pdf',
      pageCount: segment.pageIndices.length,
    }
  }

  const zip = new JSZip()

  for (const segment of segments) {
    const bytes = await createPdfFromIndices(sourcePdf, segment.pageIndices)
    zip.file(`${sourceName}-pages-${segment.label}.pdf`, bytes)
  }

  const zipBytes = await zip.generateAsync({ type: 'uint8array' })

  return {
    bytes: zipBytes,
    filename: `${sourceName}-split.zip`,
    mimeType: 'application/zip',
    pageCount: totalPages,
  }
}
