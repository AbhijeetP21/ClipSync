'use client'

import { useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { CLIPS_BUCKET, getSignedUrl } from '@/lib/storage'
import { copyImageToClipboard } from '@/lib/clipboard-image'
import { useToast } from '@/hooks/use-toast'
import { Bookmark, Copy, Download, Eye, FileText, ImageIcon, Trash2 } from 'lucide-react'
import { ClipAction } from '@/components/clip-actions'
import { formatClipTime } from '@/components/clip-card'
import { cn } from '@/lib/utils'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Clip, SavedNote } from '@/types'

type BatchItem = Clip | SavedNote

interface ClipBatchCardProps {
  items: BatchItem[]
  onDelete: (ids: string[]) => void
  // Provided in the clipboard view (save to a page); omitted for saved notes.
  onSave?: (items: BatchItem[]) => void
  // The batch just arrived from another device.
  highlight?: boolean
}

export function ClipBatchCard({ items, onDelete, onSave, highlight = false }: ClipBatchCardProps) {
  const type = items[0]?.type ?? 'image'
  const isImage = type === 'image'

  const [urls, setUrls] = useState<Record<string, string>>({})
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [preview, setPreview] = useState<{ url: string; name: string; type: string } | null>(null)
  const { toast } = useToast()

  // Fetch signed URLs for every item in the batch.
  useEffect(() => {
    let active = true
    Promise.all(
      items.map(async (item) => {
        if (!item.file_path) return [item.id, ''] as const
        const url = await getSignedUrl(item.file_path)
        return [item.id, url ?? ''] as const
      })
    ).then((pairs) => {
      if (active) setUrls(Object.fromEntries(pairs))
    })
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.map((i) => i.id).join(',')])

  const allSelected = selected.size === items.length && items.length > 0
  const targets = useMemo(
    () => (selected.size > 0 ? items.filter((i) => selected.has(i.id)) : items),
    [items, selected]
  )

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleAll = () => {
    setSelected((prev) => (prev.size === items.length ? new Set() : new Set(items.map((i) => i.id))))
  }

  const downloadOne = async (item: BatchItem) => {
    if (!item.file_path) return
    const { data } = await supabase.storage
      .from(CLIPS_BUCKET)
      .createSignedUrl(item.file_path, 60, { download: item.file_name || true })
    if (!data) return
    const a = document.createElement('a')
    a.href = data.signedUrl
    a.download = item.file_name || ''
    document.body.appendChild(a)
    a.click()
    a.remove()
  }

  const handleDownload = async () => {
    for (const item of targets) {
      // Small gap so the browser does not drop rapid sequential downloads.
      await downloadOne(item)
      await new Promise((r) => setTimeout(r, 250))
    }
  }

  const handleDelete = () => {
    onDelete(targets.map((i) => i.id))
    setSelected(new Set())
  }

  const handleSave = () => {
    onSave?.(targets)
    setSelected(new Set())
  }

  const copyImageById = async (id: string) => {
    const url = urls[id]
    if (!url) return
    const ok = await copyImageToClipboard(url)
    toast(
      ok
        ? { title: 'Image copied', description: 'The image is on your clipboard.' }
        : { title: 'Copy failed', description: 'Could not copy the image.', variant: 'destructive' }
    )
  }

  const handleCopySelected = () => {
    if (selected.size === 1) copyImageById(Array.from(selected)[0])
  }

  // Ctrl/Cmd+C copies the image currently open in the preview.
  useEffect(() => {
    if (!preview || preview.type !== 'image') return
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'c' || e.key === 'C')) {
        e.preventDefault()
        copyImageToClipboard(preview.url).then((ok) =>
          toast(
            ok
              ? { title: 'Image copied', description: 'The image is on your clipboard.' }
              : { title: 'Copy failed', description: 'Could not copy the image.', variant: 'destructive' }
          )
        )
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [preview, toast])

  const label = `${items.length} ${isImage ? 'images' : 'PDFs'}`
  const actingLabel = selected.size > 0 ? `${selected.size} selected` : 'all'
  const first = items[0]

  return (
    <>
      <article
        className={cn(
          'min-w-0 rounded-2xl border bg-card transition-[border-color,box-shadow] duration-200 hover:border-foreground/25',
          highlight && 'arrived'
        )}
      >
        <header className="flex flex-wrap items-center gap-2 py-2 pl-4 pr-2 sm:pl-5">
          <span className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
            {isImage ? (
              <ImageIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span className="font-medium text-foreground">{label}</span>
            {first && (
              <>
                <span aria-hidden="true">·</span>
                <time dateTime={first.created_at} title={new Date(first.created_at).toLocaleString()} className="truncate">
                  {formatClipTime(first.created_at)}
                </time>
              </>
            )}
          </span>
          <button
            type="button"
            onClick={toggleAll}
            className="rounded-md px-1 text-sm font-medium text-muted-foreground underline decoration-transparent underline-offset-4 transition-colors duration-200 hover:text-foreground hover:decoration-brand"
          >
            {allSelected ? 'Clear selection' : 'Select all'}
          </button>

          <div className="ml-auto flex shrink-0 items-center gap-0.5">
            {isImage && (
              <ClipAction
                tone="primary"
                alwaysShowLabel
                disabled={selected.size !== 1}
                onClick={handleCopySelected}
                label={selected.size === 1 ? 'Copy' : 'Select one image to copy it'}
                icon={<Copy className="h-4 w-4" aria-hidden="true" />}
              >
                Copy
              </ClipAction>
            )}
            {onSave && (
              <ClipAction onClick={handleSave} label={`Save ${actingLabel} to a page`} icon={<Bookmark className="h-4 w-4" aria-hidden="true" />}>
                Save
              </ClipAction>
            )}
            <ClipAction onClick={handleDownload} label={`Download ${actingLabel}`} icon={<Download className="h-4 w-4" aria-hidden="true" />}>
              Download
            </ClipAction>
            <ClipAction tone="danger" onClick={handleDelete} label={`Delete ${actingLabel}`} icon={<Trash2 className="h-4 w-4" aria-hidden="true" />} />
          </div>
        </header>

        <div className="px-4 pb-4 sm:px-5">
          {isImage ? (
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-2">
              {items.map((item) => {
                const url = urls[item.id]
                const isSel = selected.has(item.id)
                return (
                  <li
                    key={item.id}
                    className={cn(
                      'group relative aspect-square overflow-hidden rounded-xl border bg-muted',
                      isSel && 'ring-2 ring-brand ring-offset-2 ring-offset-card'
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={isSel}
                      onChange={() => toggle(item.id)}
                      aria-label={`Select ${item.file_name || 'image'}`}
                      className="absolute left-2 top-2 z-10 h-5 w-5 cursor-pointer accent-[hsl(var(--brand))]"
                    />
                    {url ? (
                      <button
                        type="button"
                        onClick={() => setPreview({ url, name: item.file_name || 'image', type })}
                        className="block h-full w-full"
                        aria-label={`Open ${item.file_name || 'image'}`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={url}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      </button>
                    ) : (
                      <div className="h-full w-full animate-pulse" />
                    )}
                  </li>
                )
              })}
            </ul>
          ) : (
            <ul className="divide-y overflow-hidden rounded-xl border">
              {items.map((item) => {
                const url = urls[item.id]
                const isSel = selected.has(item.id)
                return (
                  <li key={item.id} className={cn('flex items-center gap-3 py-1.5 pl-3 pr-1.5', isSel && 'bg-brand-soft/50')}>
                    <input
                      type="checkbox"
                      checked={isSel}
                      onChange={() => toggle(item.id)}
                      aria-label={`Select ${item.file_name || 'PDF'}`}
                      className="h-5 w-5 cursor-pointer accent-[hsl(var(--brand))]"
                    />
                    <FileText className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate text-sm" title={item.file_name || ''}>
                      {item.file_name || 'Untitled.pdf'}
                    </span>
                    <ClipAction
                      disabled={!url}
                      onClick={() => url && setPreview({ url, name: item.file_name || 'PDF', type })}
                      label={`Preview ${item.file_name || 'PDF'}`}
                      icon={<Eye className="h-4 w-4" aria-hidden="true" />}
                    >
                      Preview
                    </ClipAction>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </article>

      {/* Preview lightbox */}
      <Dialog open={preview !== null} onOpenChange={(open) => !open && setPreview(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="truncate pr-8">{preview?.name}</DialogTitle>
          </DialogHeader>
          {preview && preview.type === 'image' ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={preview.url}
              alt={preview.name}
              className="max-h-[70vh] w-full rounded-md object-contain"
            />
          ) : preview ? (
            <iframe src={preview.url} title={preview.name} className="h-[70vh] w-full rounded-md" />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  )
}
