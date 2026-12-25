'use client'

import { useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

const EMOJIS = ['📄', '📝', '📋', '📚', '📖', '📁', '🗂️', '📌', '🔖', '💡', '🎯', '⭐', '🔥', '🚀', '⚡', '🛠️', '✅', '🎨', '🎵', '🔗']

export interface PageDetails {
  name: string
  emoji: string
}

// Create a saved page, or edit an existing page's name and emoji.
// `initial` set = edit mode. Resolves true when saved, to close the dialog.
export function PageDialog({
  open,
  onOpenChange,
  initial,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  initial?: PageDetails
  onSubmit: (details: PageDetails) => Promise<boolean>
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-2xl">
        {/* Remounted on each open, so the fields start fresh. */}
        {open && <PageForm initial={initial} onSubmit={onSubmit} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function PageForm({
  initial,
  onSubmit,
  onDone,
}: {
  initial?: PageDetails
  onSubmit: (details: PageDetails) => Promise<boolean>
  onDone: () => void
}) {
  const editing = !!initial
  const [name, setName] = useState(initial?.name ?? '')
  const [emoji, setEmoji] = useState(initial?.emoji || '📄')
  const [busy, setBusy] = useState(false)
  const trimmed = name.trim()

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!trimmed || busy) return
    setBusy(true)
    const ok = await onSubmit({ name: trimmed, emoji })
    setBusy(false)
    if (ok) onDone()
  }

  return (
    <form onSubmit={submit} className="grid gap-5">
      <DialogHeader>
        <DialogTitle className="font-heading text-xl">{editing ? 'Edit page' : 'New page'}</DialogTitle>
        <DialogDescription>
          {editing ? 'Change the name or the emoji.' : 'Pages keep the clips you want to hold on to.'}
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-2">
        <label htmlFor="page-name" className="text-sm font-medium">
          Name
        </label>
        <input
          id="page-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          autoFocus
          autoComplete="off"
          placeholder="Recipes, Work links, Ideas…"
          className="h-11 rounded-xl border bg-card px-3.5 text-base outline-none transition-colors placeholder:text-muted-foreground hover:border-foreground/40 focus-visible:border-foreground/50 focus-visible:ring-2 focus-visible:ring-ring/20"
        />
      </div>

      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">Emoji</legend>
        <div role="radiogroup" aria-label="Emoji" className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
          {EMOJIS.map((e) => (
            <button
              key={e}
              type="button"
              role="radio"
              aria-checked={emoji === e}
              aria-label={e}
              onClick={() => setEmoji(e)}
              className={cn(
                'press grid h-11 place-items-center rounded-xl border text-xl transition-colors duration-200',
                emoji === e ? 'border-brand bg-brand-soft' : 'border-transparent hover:bg-accent'
              )}
            >
              {e}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={!trimmed || busy}
          className="press h-11 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? 'Saving…' : editing ? 'Save changes' : 'Create page'}
        </button>
      </div>
    </form>
  )
}
