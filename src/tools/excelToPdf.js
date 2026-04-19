export async function excelToPdf(fileBytes, filename) {
  const XLSX = await import('xlsx')
  const { PDFDocument } = await import('pdf-lib')
  const html2canvas = (await import('html2canvas')).default
  const { saveAs } = await import('file-saver')

  const workbook = XLSX.read(fileBytes, { type: 'array' })
  const newPdf = await PDFDocument.create()

  for (const sheetName of workbook.SheetNames) {
    const worksheet = workbook.Sheets[sheetName]
    const html = XLSX.utils.sheet_to_html(worksheet)

    const container = document.createElement('div')
    container.style.cssText = `
      position: fixed; left: -9999px; top: 0;
      width: 1056px; padding: 40px;
      font-family: Arial, sans-serif; font-size: 12px;
      background: white; color: black;
    `
    container.innerHTML = `
      <h3 style="margin-bottom:16px;font-size:16px">${sheetName}</h3>
      <style>
        table { border-collapse: collapse; width: 100%; }
        td, th { border: 1px solid #ccc; padding: 6px 10px; text-align: left; }
        th { background: #f5f5f5; font-weight: 600; }
      </style>
      ${html}
    `
    document.body.appendChild(container)

    await new Promise((resolve) => {
      window.setTimeout(resolve, 300)
    })

    const canvas = await html2canvas(container, {
      scale: 1,
      useCORS: true,
      backgroundColor: '#ffffff',
    })

    const imgData = canvas.toDataURL('image/jpeg', 0.9)
    const imgBytes = await fetch(imgData).then((response) => response.arrayBuffer())
    const img = await newPdf.embedJpg(imgBytes)
    const page = newPdf.addPage([canvas.width, canvas.height])
    page.drawImage(img, { x: 0, y: 0, width: canvas.width, height: canvas.height })

    document.body.removeChild(container)
  }

  const outName = filename.replace(/\.xlsx?$/i, '') + '.pdf'
  const output = await newPdf.save()
  saveAs(new Blob([output], { type: 'application/pdf' }), outName)
}
