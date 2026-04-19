export async function pdfToWord(fileBytes, filename) {
  const { getDocument, GlobalWorkerOptions } = await import('pdfjs-dist')
  const { Document, Paragraph, TextRun, Packer } = await import('docx')
  const { saveAs } = await import('file-saver')

  GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url,
  ).toString()

  const loadingTask = getDocument({ data: fileBytes })
  const pdfDoc = await loadingTask.promise
  const numPages = pdfDoc.numPages
  const allParagraphs = []

  for (let i = 1; i <= numPages; i += 1) {
    const page = await pdfDoc.getPage(i)
    const textContent = await page.getTextContent()
    const lines = {}

    textContent.items.forEach((item) => {
      const y = Math.round(item.transform[5] / 10) * 10
      if (!lines[y]) lines[y] = []
      lines[y].push(item.str)
    })

    const sortedYs = Object.keys(lines)
      .map(Number)
      .sort((a, b) => b - a)

    sortedYs.forEach((y) => {
      const text = lines[y].join(' ').trim()
      if (text) {
        allParagraphs.push(
          new Paragraph({
            children: [new TextRun({ text, size: 24 })],
          }),
        )
      }
    })

    if (i < numPages) {
      allParagraphs.push(new Paragraph({ pageBreakBefore: true, children: [] }))
    }
  }

  const doc = new Document({
    sections: [{ children: allParagraphs }],
  })

  const blob = await Packer.toBlob(doc)
  const outName = filename.replace(/\.pdf$/i, '') + '.docx'
  saveAs(blob, outName)
}
