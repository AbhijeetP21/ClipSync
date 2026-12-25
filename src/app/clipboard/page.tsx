'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { toast as sonnerToast } from 'sonner'
import { ClipboardPaste, FileUp, Search, X } from 'lucide-react'
import { useClips, isLocalClip } from '@/hooks/useClips'
import { useSavedPages } from '@/hooks/useSavedPages'
import { useToast } from '@/hooks/use-toast'
import { ClipComposer } from '@/components/clip-composer'
import { ClipCard } from '@/components/clip-card'
import { ClipBatchCard } from '@/components/clip-batch-card'
import { LiveStatus } from '@/components/live-status'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { groupItems } from '@/lib/group-clips'
import { namePastedImage, sortFiles } from '@/lib/clip-files'
import { scheduleDelete, usePendingDeletes, UNDO_MS } from '@/lib/pending-deletes'
import { cn } from '@/lib/utils'
import { Clip, ClipFormData, ClipType, SavedNote } from '@/types'

type Filter = 'all' | ClipType

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'text', label: 'Text' },
  { value: 'code', label: 'Code' },
  { value: 'image', label: 'Images' },
  { value: 'pdf', label: 'PDFs' },
]

// Group by the reader's own calendar day (not the UTC date stored with a clip).
function dayKey(iso: string) {
  const d = new Date(iso)
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
}

function dayLabel(iso: string) {
  const d = new Date(iso)
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  if (d.toDateString() === today.toDateString()) return 'Today'
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return d.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    ...(d.getFullYear() !== today.getFullYear() && { year: 'numeric' }),
  })
}

function matches(clip: Clip, query: string) {
  if (!query) return true
  const q = query.toLowerCase()
  return [clip.content, clip.file_name, clip.language].some((v) => v?.toLowerCase().includes(q))
}

export default function ClipboardPage() {
  const { clips, isLoading, error, syncStatus, createClip, createFileClips, deleteClips, saveClipsToPage } = useClips()
  const { pages } = useSavedPages()
  const { toast } = useToast()
  const hiddenIds = usePendingDeletes((s) => s.ids)
  const reduceMotion = useReducedMotion()

  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const [saveClipIds, setSaveClipIds] = useState<string[] | null>(null)
  const [dragging, setDragging] = useState(false)

  // Clips present at first load don't animate in; later ones do, and the ones
  // made on another device also get the orange "arrived" glow.
  const knownIds = useRef<Set<string> | null>(null)
  if (knownIds.current === null && !isLoading) {
    knownIds.current = new Set(clips.map((c) => c.id))
  }
  const isNew = (id: string) => knownIds.current !== null && !knownIds.current.has(id)

  // ---- adding ------------------------------------------------------------
  const handleAddClip = async (data: ClipFormData) => {
    const created = await createClip({ ...data, collapsed: false })
    if (!created) {
      toast({ title: 'The clip was not added', description: 'Check your connection and try again.', variant: 'destructive' })
      return false
    }
    return true
  }

  const handleAddFiles = useCallback(
    async (files: File[], type: ClipType) => {
      const created = await createFileClips(files, type)
      if (created.length < files.length) {
        toast({
          title: created.length === 0 ? 'Upload failed' : `${files.length - created.length} of ${files.length} files failed`,
          description: 'Check your connection and try again.',
          variant: 'destructive',
        })
      }
      return created
    },
    [createFileClips, toast]
  )

  const addFileList = useCallback(
    async (list: Iterable<File>) => {
      const { images, pdfs, notes } = sortFiles(list)
      notes.forEach((note) => toast({ title: 'Some files were skipped', description: note }))
      if (images.length > 0) await handleAddFiles(images, 'image')
      if (pdfs.length > 0) await handleAddFiles(pdfs, 'pdf')
    },
    [handleAddFiles, toast]
  )

  // Paste anywhere: images become image clips; text becomes a clip unless the
  // user is typing in a field (the add box handles its own paste).
  useEffect(() => {
    const onPaste = async (e: ClipboardEvent) => {
      const items = Array.from(e.clipboardData?.items ?? [])
      const images = items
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
      const created = await createClip({ type: 'text', content: text, collapsed: false })
      if (!created) toast({ title: 'The paste was not added', description: 'Try again.', variant: 'destructive' })
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [addFileList, createClip, toast])

  // Drop files anywhere on the page.
  useEffect(() => {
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
    window.addEventListener('dragenter', onEnter)
    window.addEventListener('dragleave', onLeave)
    window.addEventListener('dragover', onOver)
    window.addEventListener('drop', onDrop)
    return () => {
      window.removeEventListener('dragenter', onEnter)
      window.removeEventListener('dragleave', onLeave)
      window.removeEventListener('dragover', onOver)
      window.removeEventListener('drop', onDrop)
    }
  }, [addFileList])

  // ---- deleting, with undo ---------------------------------------------
  const handleDelete = (ids: string[]) => {
    const undo = scheduleDelete(ids, async (doomed) => {
      const ok = await deleteClips(doomed)
      if (!ok) toast({ title: 'Delete failed', description: 'The clip is back. Try again.', variant: 'destructive' })
    })
    sonnerToast(ids.length === 1 ? 'Clip deleted' : `${ids.length} clips deleted`, {
      duration: UNDO_MS,
      action: { label: 'Undo', onClick: undo },
    })
  }

  // ---- saving to a page -------------------------------------------------
  const handleConfirmSave = async (pageId: string) => {
    if (!saveClipIds) return
    const page = pages.find((p) => p.id === pageId)
    const result = await saveClipsToPage(saveClipIds, pageId)
    toast(
      result
        ? { title: `Saved to ${page?.name ?? 'your page'}`, description: `${saveClipIds.length === 1 ? 'The clip stays' : 'The clips stay'} here too.` }
        : { title: 'Not saved', description: 'Something went wrong. Try again.', variant: 'destructive' }
    )
    setSaveClipIds(null)
  }

  // ---- what to show -----------------------------------------------------
  const visible = useMemo(() => clips.filter((c) => !hiddenIds.has(c.id)), [clips, hiddenIds])
  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: visible.length, text: 0, code: 0, image: 0, pdf: 0 }
    visible.forEach((clip) => c[clip.type]++)
    return c
  }, [visible])
  const shown = useMemo(
    () => visible.filter((c) => (filter === 'all' || c.type === filter) && matches(c, query.trim())),
    [visible, filter, query]
  )
  const days = useMemo(() => {
    const map = new Map<string, Clip[]>()
    shown.forEach((clip) => {
      const key = dayKey(clip.created_at)
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(clip)
    })
    return Array.from(map.values())
  }, [shown])

  const enter = reduceMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.98 }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 pb-24 pt-6 sm:px-6 sm:pt-10">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">Clipboard</h1>
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          {!isLoading && visible.length > 0 && (
            <span>
              {visible.length} {visible.length === 1 ? 'clip' : 'clips'}
            </span>
          )}
          <LiveStatus status={syncStatus} />
        </div>
      </div>

      <ClipComposer onAddClip={handleAddClip} onAddFiles={handleAddFiles} />

      {visible.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Show" className="flex flex-wrap gap-1.5">
            {FILTERS.filter((f) => f.value === 'all' || counts[f.value] > 0).map((f) => (
              <button
                key={f.value}
                type="button"
                aria-pressed={filter === f.value}
                onClick={() => setFilter(f.value)}
                className={cn(
                  'press flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium',
                  filter === f.value
                    ? 'border-foreground bg-foreground text-background'
                    : 'bg-card text-muted-foreground hover:border-foreground/40 hover:text-foreground'
                )}
              >
                {f.label}
                <span className={cn('tabular-nums', filter === f.value ? 'opacity-70' : 'opacity-60')}>{counts[f.value]}</span>
              </button>
            ))}
          </div>
          <label className="relative ml-auto w-full sm:w-64">
            <span className="sr-only">Search clips</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search clips"
              className="h-10 w-full rounded-full border bg-card pl-9 pr-9 text-base outline-none transition-colors placeholder:text-muted-foreground hover:border-foreground/40 focus-visible:border-foreground/50 focus-visible:ring-2 focus-visible:ring-ring/20 sm:text-sm [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-1.5 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </label>
        </div>
      )}

      <div className="mt-6">
        {isLoading ? (
          <div className="space-y-3" aria-label="Loading clips" role="status">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-2xl border bg-card" />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-dashed px-6 py-12 text-center">
            <p className="font-heading text-xl font-bold">Your clips could not load</p>
            <p className="mt-1 text-muted-foreground">{error}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="press mt-4 h-10 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground"
            >
              Try again
            </button>
          </div>
        ) : visible.length === 0 ? (
          <div className="rounded-2xl border border-dashed px-6 py-12 text-center sm:py-16">
            <ClipboardPaste className="mx-auto h-9 w-9 text-brand" aria-hidden="true" />
            <p className="mt-4 font-heading text-2xl font-bold tracking-tight">Nothing here yet</p>
            <p className="mx-auto mt-2 max-w-md text-muted-foreground">
              Type in the box above, paste anywhere on this page, or drop in images and PDFs. Anything you add on
              another device signed in to this account shows up here too.
            </p>
          </div>
        ) : shown.length === 0 ? (
          <div className="rounded-2xl border border-dashed px-6 py-12 text-center">
            <p className="font-heading text-xl font-bold">No clips match</p>
            <p className="mt-1 text-muted-foreground">
              {query.trim() ? `Nothing ${filter === 'all' ? '' : `in ${FILTERS.find((f) => f.value === filter)?.label} `}contains "${query.trim()}".` : 'Try another filter.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setFilter('all')
                setQuery('')
              }}
              className="press mt-4 h-10 rounded-full border bg-card px-4 text-sm font-semibold hover:bg-accent"
            >
              Show all clips
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {days.map((dayClips) => (
              <section key={dayKey(dayClips[0].created_at)} aria-label={dayLabel(dayClips[0].created_at)}>
                <h2 className="sticky top-16 z-10 -mx-1 mb-3 bg-background/90 px-1 py-2 font-heading text-lg font-bold tracking-tight backdrop-blur">
                  {dayLabel(dayClips[0].created_at)}
                </h2>
                <ul className="space-y-3">
                  <AnimatePresence initial={false} mode="popLayout">
                    {groupItems(dayClips).map((group) => {
                      const ids = group.kind === 'batch' ? group.items.map((i) => i.id) : [group.item.id]
                      const fresh = isNew(ids[0])
                      const arrived = fresh && !isLocalClip(ids[0])
                      return (
                        <motion.li
                          key={group.key}
                          layout={reduceMotion ? false : 'position'}
                          initial={fresh ? enter : false}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98, transition: { duration: 0.15 } }}
                          transition={{ type: 'spring', duration: 0.4, bounce: 0 }}
                        >
                          {group.kind === 'batch' ? (
                            <ClipBatchCard
                              items={group.items}
                              highlight={arrived}
                              onDelete={handleDelete}
                              onSave={(items: (Clip | SavedNote)[]) => setSaveClipIds(items.map((i) => i.id))}
                            />
                          ) : (
                            <ClipCard
                              clip={group.item}
                              highlight={arrived}
                              onDelete={() => handleDelete([group.item.id])}
                              onSave={() => setSaveClipIds([group.item.id])}
                            />
                          )}
                        </motion.li>
                      )
                    })}
                  </AnimatePresence>
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>

      {/* Drop files anywhere */}
      {dragging && (
        <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center bg-background/80 p-6 backdrop-blur-sm">
          <div className="pop-in rounded-3xl border-2 border-dashed border-brand bg-card px-10 py-12 text-center shadow-lg">
            <FileUp className="mx-auto h-10 w-10 text-brand" aria-hidden="true" />
            <p className="mt-3 font-heading text-2xl font-bold">Drop to add</p>
            <p className="mt-1 text-muted-foreground">Images and PDFs, up to 10 MB each</p>
          </div>
        </div>
      )}

      {/* Save to a page */}
      <Dialog open={saveClipIds !== null} onOpenChange={(open) => !open && setSaveClipIds(null)}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">Save to a page</DialogTitle>
            <DialogDescription>
              Saved clips are kept until you delete them, and deleted notes wait in the trash for 7 days.
            </DialogDescription>
          </DialogHeader>
          {pages.length === 0 ? (
            <p className="text-muted-foreground">
              You have no pages yet.{' '}
              <Link href="/saved" className="font-medium text-foreground underline underline-offset-4">
                Create one on the Saved tab
              </Link>{' '}
              first.
            </p>
          ) : (
            <ul className="max-h-80 space-y-1.5 overflow-y-auto">
              {pages.map((page) => (
                <li key={page.id}>
                  <button
                    type="button"
                    onClick={() => handleConfirmSave(page.id)}
                    className="press flex w-full items-center gap-3 rounded-xl border bg-card px-3 py-2.5 text-left font-medium hover:border-foreground/40 hover:bg-accent"
                  >
                    <span className="text-xl" aria-hidden="true">
                      {page.emoji}
                    </span>
                    <span className="truncate">{page.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
