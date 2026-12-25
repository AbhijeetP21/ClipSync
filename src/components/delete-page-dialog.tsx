'use client'

import { useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

// Asks before deleting a whole page. Says exactly what goes with it, because
// unlike a note, a deleted page cannot be restored.
export function DeletePageDialog({
  page,
  noteCount,
  fileCount,
  onOpenChange,
  onConfirm,
}: {
  page: { name: string; emoji: string } | null
  noteCount: number
  fileCount: number
  onOpenChange: (open: boolean) => void
  onConfirm: () => Promise<boolean>
}) {
  const [busy, setBusy] = useState(false)

  const confirm = async () => {
    setBusy(true)
    const ok = await onConfirm()
    setBusy(false)
    if (ok) onOpenChange(false)
  }

  const contents =
    noteCount === 0
      ? 'It has no notes. Anything in its Trash goes too.'
      : `Its ${plural(noteCount, 'note', 'notes')}${fileCount > 0 ? ` (including ${plural(fileCount, 'file', 'files')})` : ''} and anything in its Trash go too.`

  return (
    <Dialog open={page !== null} onOpenChange={(open) => !busy && onOpenChange(open)}>
      <DialogContent className="rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">
            Delete {page?.emoji} {page?.name}?
          </DialogTitle>
          <DialogDescription>{contents} This can’t be undone.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            disabled={busy}
            className="press h-11 rounded-full border bg-card px-5 text-sm font-semibold hover:bg-accent"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={confirm}
            disabled={busy}
            className="press h-11 rounded-full bg-destructive px-5 text-sm font-semibold text-destructive-foreground disabled:opacity-60"
          >
            {busy ? 'Deleting…' : 'Delete page'}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
