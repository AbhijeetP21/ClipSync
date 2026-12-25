'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { toast as sonnerToast } from 'sonner'
import { ArrowLeft, GripVertical, NotebookPen, RotateCcw, Trash2 } from 'lucide-react'
import {
  closestCenter,
  DndContext,
  DragEndEvent,
  type Announcements,
  type UniqueIdentifier,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useSavedPages } from '@/hooks/useSavedPages'
import { useToast } from '@/hooks/use-toast'
import { useDropAndPaste } from '@/hooks/useDropAndPaste'
import { ClipComposer } from '@/components/clip-composer'
import { ClipCard } from '@/components/clip-card'
import { ClipBatchCard } from '@/components/clip-batch-card'
import { DropOverlay } from '@/components/drop-overlay'
import { PageMenu } from '@/components/page-menu'
import { PageDialog, PageDetails } from '@/components/page-dialog'
import { DeletePageDialog } from '@/components/delete-page-dialog'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { groupItems } from '@/lib/group-clips'
import { noteLabel } from '@/lib/note-label'
import { UNDO_MS } from '@/lib/pending-deletes'
import { cn } from '@/lib/utils'
import { ClipFormData, ClipType, SavedNote } from '@/types'

const TRASH_RETENTION_MS = 7 * 24 * 60 * 60 * 1000

function daysLeft(deletedAt?: string | null) {
  if (!deletedAt) return 0
  const expiry = new Date(deletedAt).getTime() + TRASH_RETENTION_MS
  return Math.max(0, Math.ceil((expiry - Date.now()) / (24 * 60 * 60 * 1000)))
}

// One reorderable unit (a note, or a batch of files) with its drag handle. The
// handle also works from the keyboard: Space to pick up, arrows to move.
function SortableNote({ id, children }: { id: string; children: React.ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id })
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn('relative flex items-start gap-1 sm:gap-2', isDragging && 'z-20 opacity-80')}
    >
      <button
        type="button"
        aria-label="Reorder"
        className="mt-3 grid h-9 w-7 shrink-0 cursor-grab touch-none place-items-center rounded-md text-muted-foreground transition-colors duration-200 hover:bg-accent hover:text-foreground active:cursor-grabbing"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="h-5 w-5" aria-hidden="true" />
      </button>
      <div className={cn('min-w-0 flex-1 rounded-2xl', isDragging && 'shadow-xl')}>{children}</div>
    </li>
  )
}

export default function SavedPage() {
  const params = useParams()
  const router = useRouter()
  const pageId = params.pageId as string
  const {
    pages,
    isLoading,
    createNote,
    createFileNotes,
    deleteNotes,
    restoreNote,
    permanentlyDeleteNote,
    purgeExpiredTrash,
    getTrashedNotes,
    updatePage,
    deletePage,
    setNotePositions,
    getNotesByPage,
  } = useSavedPages()
  const { toast } = useToast()

  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [trashOpen, setTrashOpen] = useState(false)
  const [trash, setTrash] = useState<SavedNote[] | null>(null)
  const [confirmingId, setConfirmingId] = useState<string | null>(null)
  // Set while this page is being deleted, so its removal doesn't flash "not found".
  const [leaving, setLeaving] = useState(false)

  // An 8px move starts a drag, so plain clicks still reach the card's buttons.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const page = pages.find((p) => p.id === pageId)
  const pageNotes = getNotesByPage(pageId)
  const groups = groupItems(pageNotes)
  const fileCount = pageNotes.filter((n) => n.file_path).length

  // Remove trash older than 7 days whenever the page opens.
  useEffect(() => {
    purgeExpiredTrash(pageId)
  }, [pageId, purgeExpiredTrash])

  // ---- adding ------------------------------------------------------------
  const handleAddNote = async (data: ClipFormData) => {
    const created = await createNote(pageId, { ...data, collapsed: false } as Parameters<typeof createNote>[1])
    if (!created) {
      toast({ title: 'The note was not added', description: 'Check your connection and try again.', variant: 'destructive' })
      return false
    }
    return true
  }

  const handleAddFiles = useCallback(
    async (files: File[], type: ClipType) => {
      const created = await createFileNotes(pageId, files, type)
      if (created.length < files.length) {
        toast({
          title: created.length === 0 ? 'Upload failed' : `${files.length - created.length} of ${files.length} files failed`,
          description: 'Check your connection and try again.',
          variant: 'destructive',
        })
      }
      return created
    },
    [createFileNotes, pageId, toast]
  )

  const { dragging } = useDropAndPaste({
    addFiles: handleAddFiles,
    addText: async (text) => {
      const created = await createNote(pageId, { type: 'text', content: text, collapsed: false } as Parameters<typeof createNote>[1])
      if (!created) toast({ title: 'The paste was not added', description: 'Try again.', variant: 'destructive' })
    },
  })

  // ---- deleting: to the Trash, with undo --------------------------------
  const handleDelete = async (ids: string[]) => {
    const ok = await deleteNotes(ids)
    if (!ok) {
      toast({ title: 'Delete failed', description: 'Try again.', variant: 'destructive' })
      return
    }
    sonnerToast(ids.length === 1 ? 'Moved to Trash' : `${ids.length} notes moved to Trash`, {
      description: 'Kept for 7 days.',
      duration: UNDO_MS,
      action: {
        label: 'Undo',
        onClick: async () => {
          const results = await Promise.all(ids.map((id) => restoreNote(id)))
          if (results.some((r) => !r)) toast({ title: 'Some notes were not restored', description: 'Find them in the Trash.', variant: 'destructive' })
        },
      },
    })
  }

  // ---- reordering -------------------------------------------------------
  const handleDragEnd = async ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    const from = groups.findIndex((g) => g.key === active.id)
    const to = groups.findIndex((g) => g.key === over.id)
    if (from === -1 || to === -1) return
    // Move whole units (a note, or a batch as one block), then save every note's place.
    const orderedIds = arrayMove(groups, from, to).flatMap((g) => (g.kind === 'batch' ? g.items.map((i) => i.id) : [g.item.id]))
    const ok = await setNotePositions(orderedIds)
    if (!ok) toast({ title: 'The new order was not saved', description: 'Try again.', variant: 'destructive' })
  }

  // What screen readers hear while moving a note: its text and position, not ids.
  const unitName = (id: UniqueIdentifier) => {
    const g = groups.find((u) => u.key === id)
    if (!g) return 'Note'
    return g.kind === 'batch' ? `${g.items.length} files` : `“${noteLabel(g.item, 40)}”`
  }
  const place = (id: UniqueIdentifier) => `position ${groups.findIndex((u) => u.key === id) + 1} of ${groups.length}`
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${unitName(active.id)}, at ${place(active.id)}.`,
    onDragOver: ({ active, over }) => (over ? `${unitName(active.id)} is over ${place(over.id)}.` : undefined),
    onDragEnd: ({ active, over }) =>
      over ? `${unitName(active.id)} dropped at ${place(over.id)}.` : `${unitName(active.id)} dropped.`,
    onDragCancel: ({ active }) => `Move cancelled. ${unitName(active.id)} is back where it was.`,
  }

  // ---- page -------------------------------------------------------------
  const handleEdit = async (details: PageDetails) => {
    const ok = await updatePage(pageId, details)
    if (!ok) toast({ title: 'The page was not changed', description: 'Try again.', variant: 'destructive' })
    return ok
  }

  const handleDeletePage = async () => {
    const name = page?.name
    setLeaving(true)
    const ok = await deletePage(pageId)
    if (!ok) {
      setLeaving(false)
      toast({ title: 'The page was not deleted', description: 'Try again.', variant: 'destructive' })
      return false
    }
    toast({ title: `Deleted ${name}` })
    router.push('/saved')
    return true
  }

  // ---- trash ------------------------------------------------------------
  const openTrash = async () => {
    setTrash(null)
    setConfirmingId(null)
    setTrashOpen(true)
    setTrash(await getTrashedNotes(pageId))
  }

  const handleRestore = async (id: string) => {
    if (await restoreNote(id)) setTrash((t) => t?.filter((n) => n.id !== id) ?? null)
    else toast({ title: 'The note was not restored', description: 'Try again.', variant: 'destructive' })
  }

  const handleDeleteForever = async (note: SavedNote) => {
    if (await permanentlyDeleteNote(note.id, note.file_path)) setTrash((t) => t?.filter((n) => n.id !== note.id) ?? null)
    else toast({ title: 'The note was not deleted', description: 'Try again.', variant: 'destructive' })
    setConfirmingId(null)
  }

  // ---- states before the page is known --------------------------------
  if (!page) {
    if (leaving) return null
    return (
      <div className="mx-auto w-full max-w-4xl px-4 pb-24 pt-6 sm:px-6 sm:pt-10">
        {isLoading ? (
          <div role="status" aria-label="Loading page" className="space-y-4">
            <div className="h-4 w-16 animate-pulse rounded bg-muted" />
            <div className="h-10 w-2/3 max-w-sm animate-pulse rounded-lg bg-muted" />
            <div className="h-32 animate-pulse rounded-2xl border bg-card" />
            <div className="h-24 animate-pulse rounded-2xl border bg-card" />
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed px-6 py-12 text-center">
            <p className="font-heading text-2xl font-bold tracking-tight">This page doesn’t exist</p>
            <p className="mt-2 text-muted-foreground">It may have been deleted, maybe on another device.</p>
            <Link
              href="/saved"
              className="press mt-5 inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              All saved pages
            </Link>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 pb-24 pt-6 sm:px-6 sm:pt-10">
      <Link
        href="/saved"
        className="-ml-1 inline-flex items-center gap-1 rounded-md px-1 py-0.5 text-sm font-medium text-muted-foreground transition-colors duration-200 hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Saved
      </Link>

      <div className="mb-5 mt-2 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="flex items-start gap-2 font-heading text-3xl font-bold tracking-tight sm:text-4xl">
            <span aria-hidden="true">{page.emoji}</span>
            <span className="min-w-0 break-words">{page.name}</span>
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {pageNotes.length === 0 ? 'No notes yet' : `${pageNotes.length} ${pageNotes.length === 1 ? 'note' : 'notes'}`}
          </p>
        </div>
        <div className="mt-1 flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={openTrash}
            className="press flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-full border bg-card text-sm font-medium text-muted-foreground transition-colors duration-200 hover:bg-accent hover:text-foreground sm:px-3.5"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            {/* Icon only on phones, to leave room for the page name. */}
            <span className="max-sm:sr-only">Trash</span>
          </button>
          <PageMenu pageName={page.name} onEdit={() => setEditOpen(true)} onDelete={() => setDeleteOpen(true)} />
        </div>
      </div>

      <ClipComposer onAddClip={handleAddNote} onAddFiles={handleAddFiles} placeholder="Paste or type a note…" noun="note" />

      <div className="mt-6">
        {pageNotes.length === 0 ? (
          <div className="rounded-2xl border border-dashed px-6 py-12 text-center">
            <NotebookPen className="mx-auto h-9 w-9 text-brand" aria-hidden="true" />
            <p className="mt-4 font-heading text-2xl font-bold tracking-tight">Nothing on this page yet</p>
            <p className="mx-auto mt-2 max-w-md text-muted-foreground">
              Type in the box above, paste or drop files anywhere here, or use Save on a clip in your{' '}
              <Link href="/clipboard" className="font-medium text-foreground underline underline-offset-4">
                Clipboard
              </Link>
              .
            </p>
          </div>
        ) : (
          <>
            {groups.length > 1 && (
              <p className="mb-3 flex items-center gap-1 text-sm text-muted-foreground">
                Drag <GripVertical className="h-4 w-4" aria-hidden="true" /> to reorder.
              </p>
            )}
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
              accessibility={{
                announcements,
                screenReaderInstructions: {
                  draggable: 'To move this note, press Space. Use the arrow keys to move it, then Space to drop it, or Escape to cancel.',
                },
              }}
            >
              <SortableContext items={groups.map((g) => g.key)} strategy={verticalListSortingStrategy}>
                <ul className="space-y-3">
                  {groups.map((group) => (
                    <SortableNote key={group.key} id={group.key}>
                      {group.kind === 'batch' ? (
                        <ClipBatchCard items={group.items} onDelete={handleDelete} />
                      ) : (
                        <ClipCard clip={group.item} onDelete={() => handleDelete([group.item.id])} />
                      )}
                    </SortableNote>
                  ))}
                </ul>
              </SortableContext>
            </DndContext>
          </>
        )}
      </div>

      <DropOverlay show={dragging} />

      <PageDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        initial={{ name: page.name, emoji: page.emoji }}
        onSubmit={handleEdit}
      />
      <DeletePageDialog
        page={deleteOpen ? page : null}
        noteCount={pageNotes.length}
        fileCount={fileCount}
        onOpenChange={setDeleteOpen}
        onConfirm={handleDeletePage}
      />

      {/* Trash */}
      <Dialog open={trashOpen} onOpenChange={setTrashOpen}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">Trash</DialogTitle>
            <DialogDescription>Deleted notes stay here for 7 days, then they’re removed for good.</DialogDescription>
          </DialogHeader>
          {trash === null ? (
            <p role="status" className="py-4 text-sm text-muted-foreground">
              Loading…
            </p>
          ) : trash.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">The Trash is empty.</p>
          ) : (
            <ul className="-mx-1 max-h-[60vh] space-y-2 overflow-y-auto px-1">
              {trash.map((note) => {
                const days = daysLeft(note.deleted_at)
                const confirming = confirmingId === note.id
                return (
                  <li key={note.id} className="rounded-xl border bg-card p-3">
                    <p className="truncate text-sm font-medium">{noteLabel(note, 60)}</p>
                    <p className="text-xs text-muted-foreground">
                      {days <= 1 ? 'Removed within a day' : `Removed in ${days} days`}
                    </p>
                    <div className="mt-2 flex flex-wrap justify-end gap-1.5">
                      {confirming ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setConfirmingId(null)}
                            className="press h-9 rounded-full border px-3.5 text-sm font-medium hover:bg-accent"
                          >
                            Keep
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteForever(note)}
                            className="press h-9 rounded-full bg-destructive px-3.5 text-sm font-semibold text-destructive-foreground"
                          >
                            Delete forever
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setConfirmingId(note.id)}
                            className="press h-9 rounded-full px-3.5 text-sm font-medium text-danger-text hover:bg-accent"
                          >
                            Delete…
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRestore(note.id)}
                            className="press flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium hover:bg-accent"
                          >
                            <RotateCcw className="h-4 w-4" aria-hidden="true" />
                            Restore
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
