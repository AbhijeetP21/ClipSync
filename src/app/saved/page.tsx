'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Bookmark, Plus } from 'lucide-react'
import { useSavedPages } from '@/hooks/useSavedPages'
import { useToast } from '@/hooks/use-toast'
import { PageDialog, PageDetails } from '@/components/page-dialog'
import { DeletePageDialog } from '@/components/delete-page-dialog'
import { PageMenu } from '@/components/page-menu'
import { formatClipTime } from '@/components/clip-card'
import { noteLabel } from '@/lib/note-label'
import { SavedNote, SavedPage } from '@/types'

interface PageSummary {
  count: number
  files: number
  newest?: SavedNote
}

export default function SavedPagesPage() {
  const { pages, notes, isLoading, error, createPage, updatePage, deletePage } = useSavedPages()
  const { toast } = useToast()
  const router = useRouter()
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState<SavedPage | null>(null)
  const [deleting, setDeleting] = useState<SavedPage | null>(null)

  // Per page: how many notes, how many of them are files, and the newest one.
  const summaries = useMemo(() => {
    const map = new Map<string, PageSummary>()
    for (const note of notes) {
      const s = map.get(note.page_id) ?? { count: 0, files: 0 }
      s.count++
      if (note.file_path) s.files++
      if (!s.newest || note.created_at > s.newest.created_at) s.newest = note
      map.set(note.page_id, s)
    }
    return map
  }, [notes])
  const summaryOf = (id: string): PageSummary => summaries.get(id) ?? { count: 0, files: 0 }

  const handleCreate = async ({ name, emoji }: PageDetails) => {
    const page = await createPage(name, emoji)
    if (!page) {
      toast({ title: 'The page was not created', description: 'Check your connection and try again.', variant: 'destructive' })
      return false
    }
    router.push(`/saved/${page.id}`)
    return true
  }

  const handleEdit = async (details: PageDetails) => {
    if (!editing) return false
    const ok = await updatePage(editing.id, details)
    if (!ok) toast({ title: 'The page was not changed', description: 'Try again.', variant: 'destructive' })
    return ok
  }

  const handleDelete = async () => {
    if (!deleting) return false
    const ok = await deletePage(deleting.id)
    toast(
      ok
        ? { title: `Deleted ${deleting.name}` }
        : { title: 'The page was not deleted', description: 'Try again.', variant: 'destructive' }
    )
    return ok
  }

  const newPageButton = (
    <button
      type="button"
      onClick={() => setCreating(true)}
      className="press flex h-10 items-center gap-1.5 rounded-full bg-primary pl-3.5 pr-4 text-sm font-semibold text-primary-foreground"
    >
      <Plus className="h-4 w-4" aria-hidden="true" />
      New page
    </button>
  )

  return (
    <div className="mx-auto w-full max-w-4xl px-4 pb-24 pt-6 sm:px-6 sm:pt-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div>
          <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">Saved</h1>
          {!isLoading && pages.length > 0 && (
            <p className="mt-1 text-sm text-muted-foreground">
              {pages.length} {pages.length === 1 ? 'page' : 'pages'}. Saved clips stay until you delete them.
            </p>
          )}
        </div>
        {!isLoading && pages.length > 0 && newPageButton}
      </div>

      {isLoading ? (
        <div className="overflow-hidden rounded-2xl border bg-card" role="status" aria-label="Loading pages">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-3 border-b px-4 py-4 last:border-b-0 sm:px-5">
              <div className="h-11 w-11 animate-pulse rounded-xl bg-muted" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
                <div className="h-3 w-2/3 animate-pulse rounded bg-muted" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-dashed px-6 py-12 text-center">
          <p className="font-heading text-xl font-bold">Your pages could not load</p>
          <p className="mt-1 text-muted-foreground">{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="press mt-4 h-10 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground"
          >
            Try again
          </button>
        </div>
      ) : pages.length === 0 ? (
        <div className="rounded-2xl border border-dashed px-6 py-12 text-center sm:py-16">
          <Bookmark className="mx-auto h-9 w-9 text-brand" aria-hidden="true" />
          <p className="mt-4 font-heading text-2xl font-bold tracking-tight">No saved pages yet</p>
          <p className="mx-auto mt-2 mb-6 max-w-md text-muted-foreground">
            A page keeps clips you want to hold on to, like recipes or work links. Make one, then use Save on any clip
            in your Clipboard.
          </p>
          <div className="flex justify-center">{newPageButton}</div>
        </div>
      ) : (
        <ul className="overflow-hidden rounded-2xl border bg-card">
          {pages.map((page) => {
            const { count, newest } = summaryOf(page.id)
            return (
              <li
                key={page.id}
                className="relative flex items-center gap-3 border-b px-4 py-3.5 transition-colors duration-200 last:border-b-0 hover:bg-accent/60 has-[a:focus-visible]:bg-accent/60 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-inset has-[a:focus-visible]:ring-ring sm:px-5"
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-muted text-2xl" aria-hidden="true">
                  {page.emoji}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    {/* The link covers the whole row; the menu sits above it. */}
                    <Link
                      href={`/saved/${page.id}`}
                      className="truncate font-semibold outline-none after:absolute after:inset-0 focus-visible:outline-none"
                    >
                      {page.name}
                    </Link>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {formatClipTime(newest?.created_at ?? page.created_at)}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-sm text-muted-foreground">
                    {count === 0 ? 'Empty' : `${count} ${count === 1 ? 'note' : 'notes'}`}
                    {newest && <> · {noteLabel(newest)}</>}
                  </p>
                </div>
                <PageMenu
                  pageName={page.name}
                  onEdit={() => setEditing(page)}
                  onDelete={() => setDeleting(page)}
                  className="relative z-10 -mr-2"
                />
              </li>
            )
          })}
        </ul>
      )}

      <PageDialog open={creating} onOpenChange={setCreating} onSubmit={handleCreate} />
      <PageDialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        initial={editing ? { name: editing.name, emoji: editing.emoji } : undefined}
        onSubmit={handleEdit}
      />
      <DeletePageDialog
        page={deleting}
        noteCount={deleting ? summaryOf(deleting.id).count : 0}
        fileCount={deleting ? summaryOf(deleting.id).files : 0}
        onOpenChange={(open) => !open && setDeleting(null)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
