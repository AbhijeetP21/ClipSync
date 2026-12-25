import { MAX_FILE_SIZE, isImageFile, isPdfFile } from '@/lib/storage'

// Upload limits, per upload.
export const MAX_IMAGES = 10
export const MAX_PDFS = 5

export interface SortedFiles {
  images: File[]
  pdfs: File[]
  // Plain-language notes about anything left out, for a toast.
  notes: string[]
}

// Sort chosen, dropped or pasted files into images and PDFs, applying the size
// and count limits, so the user never has to say which kind they are adding.
export function sortFiles(list: Iterable<File>): SortedFiles {
  const files = Array.from(list)
  const notes: string[] = []

  const unsupported = files.filter((f) => !isImageFile(f) && !isPdfFile(f))
  const tooBig = files.filter((f) => (isImageFile(f) || isPdfFile(f)) && f.size > MAX_FILE_SIZE)
  let images = files.filter((f) => isImageFile(f) && f.size <= MAX_FILE_SIZE)
  let pdfs = files.filter((f) => !isImageFile(f) && isPdfFile(f) && f.size <= MAX_FILE_SIZE)

  if (unsupported.length > 0) {
    notes.push(
      `${unsupported.length === 1 ? `"${unsupported[0].name}" was` : `${unsupported.length} files were`} skipped: only images and PDFs can be added.`
    )
  }
  if (tooBig.length > 0) {
    notes.push(
      `${tooBig.length === 1 ? `"${tooBig[0].name}" is` : `${tooBig.length} files are`} over 10 MB, so ${tooBig.length === 1 ? 'it was' : 'they were'} skipped.`
    )
  }
  if (images.length > MAX_IMAGES) {
    notes.push(`Only the first ${MAX_IMAGES} images were added. Add the rest in another go.`)
    images = images.slice(0, MAX_IMAGES)
  }
  if (pdfs.length > MAX_PDFS) {
    notes.push(`Only the first ${MAX_PDFS} PDFs were added. Add the rest in another go.`)
    pdfs = pdfs.slice(0, MAX_PDFS)
  }

  return { images, pdfs, notes }
}

// Pasted screenshots arrive as "image.png"; give each a unique name.
export function namePastedImage(file: File, index: number): File {
  if (file.name && file.name !== 'image.png') return file
  return new File([file], `pasted-${Date.now()}-${index}.png`, { type: file.type || 'image/png' })
}
