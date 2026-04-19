export async function unlockPdf({ file, password }) {
  if (!file) {
    throw new Error('Select a PDF file to unlock.')
  }

  if (!password) {
    throw new Error('Enter the document password to continue.')
  }

  throw new Error(
    'Password unlocking is not supported by the current PDF engine (pdf-lib). A different decryption-capable library is required.',
  )
}
