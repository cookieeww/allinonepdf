import JSZip from 'jszip'
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'

if (typeof window !== 'undefined' && !GlobalWorkerOptions.workerPort) {
  GlobalWorkerOptions.workerPort = new Worker(
    new URL('pdfjs-dist/build/pdf.worker.mjs', import.meta.url),
    { type: 'module' },
  )
}

function baseName(filename) {
  return filename.replace(/\.pdf$/i, '')
}

function parsePageSelection(rangeText, totalPages) {
  if (!rangeText || rangeText.trim().toLowerCase() === 'all') {
    return Array.from({ length: totalPages }, (_, index) => index + 1)
  }

  const pages = new Set()
  const tokens = rangeText
    .split(',')
    .map((token) => token.trim())
    .filter(Boolean)

  if (!tokens.length) {
    throw new Error('Enter a page range like "all" or "1-3,5".')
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
        pages.add(page)
      }
      continue
    }

    const page = Number(token)
    if (!Number.isInteger(page) || page < 1 || page > totalPages) {
      throw new Error(`Invalid page "${token}".`)
    }
    pages.add(page)
  }

  return [...pages]
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Unable to render the page as an image.'))
          return
        }

        resolve(blob)
      },
      type,
      quality,
    )
  })
}

export async function pdfToImage({ file, format, quality, dpi, rangeText }) {
  if (!file) {
    throw new Error('Select a PDF file to convert.')
  }

  const data = new Uint8Array(await file.arrayBuffer())
  const pdf = await getDocument({ data }).promise
  const selectedPages = parsePageSelection(rangeText, pdf.numPages)
  const scale = Number(dpi) / 72
  const mimeType = format === 'jpg' ? 'image/jpeg' : 'image/png'
  const extension = format === 'jpg' ? 'jpg' : 'png'
  const qualityValue = format === 'jpg' ? Number(quality) / 100 : undefined
  const sourceName = baseName(file.name)

  if (selectedPages.length === 1) {
    const pageNumber = selectedPages[0]
    const page = await pdf.getPage(pageNumber)
    const viewport = page.getViewport({ scale })
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')

    canvas.width = Math.ceil(viewport.width)
    canvas.height = Math.ceil(viewport.height)

    await page.render({ canvasContext: context, viewport }).promise
    const blob = await canvasToBlob(canvas, mimeType, qualityValue)
    const bytes = new Uint8Array(await blob.arrayBuffer())

    return {
      bytes,
      filename: `${sourceName}-page-${pageNumber}.${extension}`,
      mimeType,
      pageCount: 1,
    }
  }

  const zip = new JSZip()

  for (const pageNumber of selectedPages) {
    const page = await pdf.getPage(pageNumber)
    const viewport = page.getViewport({ scale })
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')

    canvas.width = Math.ceil(viewport.width)
    canvas.height = Math.ceil(viewport.height)

    await page.render({ canvasContext: context, viewport }).promise
    const blob = await canvasToBlob(canvas, mimeType, qualityValue)
    zip.file(`${sourceName}-page-${pageNumber}.${extension}`, blob)
  }

  const zipBytes = await zip.generateAsync({ type: 'uint8array' })

  return {
    bytes: zipBytes,
    filename: `${sourceName}-images.zip`,
    mimeType: 'application/zip',
    pageCount: selectedPages.length,
  }
}
