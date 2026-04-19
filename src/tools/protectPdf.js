export async function protectPdf(fileBytes, userPassword) {
  const { PDFDocument, PDFName, PDFString, PDFHexString } = await import('pdf-lib')
  const { saveAs } = await import('file-saver')

  const safeCopy = new Uint8Array(fileBytes).buffer
  const pdfDoc = await PDFDocument.load(safeCopy)

  const savedBytes = await pdfDoc.save({
    userPassword: String(userPassword),
    ownerPassword: String(userPassword) + '_owner',
    permissions: {
      printing: 'highResolution',
      modifying: false,
      copying: false,
      annotating: false,
      fillingForms: true,
      contentAccessibility: true,
      documentAssembly: false,
    },
  })

  const decoder = new TextDecoder('latin1')
  const text = decoder.decode(savedBytes.slice(0, 2048))
  if (!text.includes('Encrypt') && !text.includes('encrypt')) {
    throw new Error('Encryption failed — output PDF is not encrypted')
  }

  saveAs(
    new Blob([savedBytes], { type: 'application/pdf' }),
    'protected.pdf'
  )

  return true
}
