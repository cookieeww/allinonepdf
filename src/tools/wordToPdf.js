export async function wordToPdf(fileBytes, filename) {
  const mammoth = await import('mammoth')
  const { PDFDocument } = await import('pdf-lib')
  const html2canvas = (await import('html2canvas')).default
  const { saveAs } = await import('file-saver')

  const result = await mammoth.convertToHtml({ arrayBuffer: fileBytes })
  const html = result.value

  const container = document.createElement('div')
  container.style.cssText = `
    position: fixed; left: -9999px; top: 0;
    width: 794px; padding: 60px;
    font-family: Arial, sans-serif;
    font-size: 14px; line-height: 1.6;
    background: white; color: black;
  `
  container.innerHTML = html
  document.body.appendChild(container)

  await new Promise((resolve) => {
    window.setTimeout(resolve, 500)
  })

  const A4_HEIGHT = 1123
  const totalHeight = container.scrollHeight
  const numPages = Math.ceil(totalHeight / A4_HEIGHT)
  const newPdf = await PDFDocument.create()

  for (let i = 0; i < numPages; i += 1) {
    const canvas = await html2canvas(container, {
      y: i * A4_HEIGHT,
      height: A4_HEIGHT,
      width: 794,
      scale: 1,
      useCORS: true,
      backgroundColor: '#ffffff',
    })

    const imgData = canvas.toDataURL('image/jpeg', 0.9)
    const imgBytes = await fetch(imgData).then((response) => response.arrayBuffer())
    const img = await newPdf.embedJpg(imgBytes)
    const page = newPdf.addPage([794, A4_HEIGHT])
    page.drawImage(img, { x: 0, y: 0, width: 794, height: A4_HEIGHT })
  }

  document.body.removeChild(container)

  const outName = filename.replace(/\.docx?$/i, '') + '.pdf'
  const output = await newPdf.save()
  saveAs(new Blob([output], { type: 'application/pdf' }), outName)
}
