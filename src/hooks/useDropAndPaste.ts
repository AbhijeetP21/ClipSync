import { useCallback, useEffect, useRef, useState } from 'react'
import { useToast } from '@/hooks/use-toast'
import { namePastedImage, sortFiles } from '@/lib/clip-files'
import { ClipType } from '@/types'

interface Options {
  // Upload files of one type (images, or PDFs) as one batch.
  addFiles: (files: File[], type: ClipType) => Promise<unknown>
  // Add pasted text as a new item.
  addText: (text: string) => Promise<unknown>
}

// Paste anywhere and drop files anywhere on a page. Pasted images and dropped
// images/PDFs are uploaded; pasted text becomes an item unless the user is
// typing in a field (fields handle their own paste). Returns `dragging` for the
// drop overlay, and `addFileList` for other file sources.
export function useDropAndPaste({ addFiles, addText }: Options) {
  const { toast } = useToast()
  const [dragging, setDragging] = useState(false)

  // The listeners are attached once; they read the latest callbacks from here.
  const latest = useRef({ addFiles, addText, toast })
  useEffect(() => {
    latest.current = { addFiles, addText, toast }
  })

  const addFileList = useCallback(async (list: Iterable<File>) => {
    const { images, pdfs, notes } = sortFiles(list)
    notes.forEach((note) => latest.current.toast({ title: 'Some files were skipped', description: note }))
    if (images.length > 0) await latest.current.addFiles(images, 'image')
    if (pdfs.length > 0) await latest.current.addFiles(pdfs, 'pdf')
  }, [])

  useEffect(() => {
    const onPaste = async (e: ClipboardEvent) => {
      const images = Array.from(e.clipboardData?.items ?? [])
        .filter((i) => i.kind === 'file' && i.type.startsWith('image/'))
        .map((i) => i.getAsFile())
        .filter((f): f is File => !!f)
        .map(namePastedImage)

      if (images.length > 0) {
        e.preventDefault()
        await addFileList(images)
        return
      }

      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return
      const text = e.clipboardData?.getData('text/plain')?.trim()
      if (!text) return
      e.preventDefault()
      await latest.current.addText(text)
    }

    let depth = 0
    const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes('Files')
    const onEnter = (e: DragEvent) => {
      if (!hasFiles(e)) return
      depth++
      setDragging(true)
    }
    const onLeave = (e: DragEvent) => {
      if (!hasFiles(e)) return
      depth = Math.max(0, depth - 1)
      if (depth === 0) setDragging(false)
    }
    const onOver = (e: DragEvent) => {
      if (hasFiles(e)) e.preventDefault()
    }
    const onDrop = (e: DragEvent) => {
      if (!hasFiles(e)) return
      e.preventDefault()
      depth = 0
      setDragging(false)
      if (e.dataTransfer?.files.length) addFileList(e.dataTransfer.files)
    }

    window.addEventListener('paste', onPaste)
    window.addEventListener('dragenter', onEnter)
    window.addEventListener('dragleave', onLeave)
    window.addEventListener('dragover', onOver)
    window.addEventListener('drop', onDrop)
    return () => {
      window.removeEventListener('paste', onPaste)
      window.removeEventListener('dragenter', onEnter)
      window.removeEventListener('dragleave', onLeave)
      window.removeEventListener('dragover', onOver)
      window.removeEventListener('drop', onDrop)
    }
  }, [addFileList])

  return { dragging, addFileList }
}
