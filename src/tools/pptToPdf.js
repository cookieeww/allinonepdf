export async function pptToPdf(fileBytes, filename) {
  const JSZip = (await import('jszip')).default
  const { PDFDocument } = await import('pdf-lib')
  const html2canvas = (await import('html2canvas')).default
  const { saveAs } = await import('file-saver')

  const zip = await JSZip.loadAsync(fileBytes)
  const slideFiles = Object.keys(zip.files)
    .filter((file) => file.match(/^ppt\/slides\/slide[0-9]+\.xml$/))
    .sort((a, b) => {
      const na = parseInt(a.match(/\d+/u)[0], 10)
      const nb = parseInt(b.match(/\d+/u)[0], 10)
      return na - nb
    })

  const newPdf = await PDFDocument.create()

  for (const slideFile of slideFiles) {
    const xml = await zip.files[slideFile].async('string')
    const textMatches = [...xml.matchAll(/<a:t[^>]*>([^<]*)<\/a:t>/gu)]
    const texts = textMatches.map((match) => match[1]).filter(Boolean)

    const container = document.createElement('div')
    container.style.cssText = `
      position: fixed; left: -9999px; top: 0;
      width: 960px; height: 540px; padding: 60px;
      font-family: Arial, sans-serif;
      background: white; color: black;
      display: flex; flex-direction: column; justify-content: center;
    `
    container.innerHTML = texts
      .map(
        (text, index) => `<p style="font-size:${index === 0 ? '28px' : '16px'};
          font-weight:${index === 0 ? '700' : '400'};
          margin-bottom:12px;line-height:1.4">${text}</p>`,
      )
      .join('')

    document.body.appendChild(container)

    await new Promise((resolve) => {
      window.setTimeout(resolve, 200)
    })

    const canvas = await html2canvas(container, {
      scale: 1,
      width: 960,
      height: 540,
      backgroundColor: '#ffffff',
    })

    const imgData = canvas.toDataURL('image/jpeg', 0.9)
    const imgBytes = await fetch(imgData).then((response) => response.arrayBuffer())
    const img = await newPdf.embedJpg(imgBytes)
    const page = newPdf.addPage([960, 540])
    page.drawImage(img, { x: 0, y: 0, width: 960, height: 540 })

    document.body.removeChild(container)
  }

  const outName = filename.replace(/\.pptx?$/i, '') + '.pdf'
  const output = await newPdf.save()
  saveAs(new Blob([output], { type: 'application/pdf' }), outName)
}
