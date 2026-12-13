/** The API's limit for a selfie or a document photo. */
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024

const TOO_LARGE = 'That image is larger than 2 MB. Choose a smaller photo.'

/**
 * A photo ready to upload. Phone cameras often go over the limit, so a large one is scaled down to fit
 * instead of being turned away. Throws an Error with words for the person.
 */
export async function fitImage(file: File): Promise<File> {
  if (!/^image\/(png|jpe?g)$/.test(file.type)) throw new Error('Use a PNG or JPG image.')
  if (file.size <= MAX_IMAGE_BYTES) return file
  if (typeof createImageBitmap !== 'function') throw new Error(TOO_LARGE)

  const bitmap = await createImageBitmap(file)
  try {
    for (const [edge, quality] of [[2000, 0.85], [1600, 0.8], [1200, 0.75]]) {
      const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(bitmap.width * scale)
      canvas.height = Math.round(bitmap.height * scale)
      const context = canvas.getContext('2d')
      if (!context) break
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', quality))
      if (blob && blob.size <= MAX_IMAGE_BYTES) return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' })
    }
  } finally {
    bitmap.close()
  }
  throw new Error(TOO_LARGE)
}
