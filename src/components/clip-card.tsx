'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneDark, oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism'
import { formatDistanceToNow } from 'date-fns'
import { Bookmark, Check, Code2, Copy, Download, FileText, ImageIcon, Trash2, Type } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { CLIPS_BUCKET, getSignedUrl } from '@/lib/storage'
import { useStore } from '@/lib/store'
import { copyImageToClipboard } from '@/lib/clipboard-image'
import { useToast } from '@/hooks/use-toast'
import { ClipAction } from '@/components/clip-actions'
import { LANGUAGE_OPTIONS } from '@/components/clip-composer'
import { cn } from '@/lib/utils'
import { ClipCardProps } from '@/types'

const TYPE_META = {
  text: { label: 'Text', Icon: Type },
  code: { label: 'Code', Icon: Code2 },
  image: { label: 'Image', Icon: ImageIcon },
  pdf: { label: 'PDF', Icon: FileText },
} as const

// Long text and code start folded, with a fade, and open in place.
const isLong = (content: string) => content.length > 420 || content.split('\n').length > 9

// The resolved light/dark mode, so code colours match the page.
const DARK_QUERY = '(prefers-color-scheme: dark)'
const subscribeToScheme = (onChange: () => void) => {
  const mq = window.matchMedia(DARK_QUERY)
  mq.addEventListener('change', onChange)
  return () => mq.removeEventListener('change', onChange)
}
function useIsDark() {
  const theme = useStore((s) => s.theme)
  const deviceDark = useSyncExternalStore(
    subscribeToScheme,
    () => window.matchMedia(DARK_QUERY).matches,
    () => false
  )
  return theme === 'dark' || (theme === 'system' && deviceDark)
}

export function formatClipTime(iso: string) {
  return formatDistanceToNow(new Date(iso), { addSuffix: true })
}

export function ClipCard({ clip, onDelete, onSave, highlight = false }: ClipCardProps & { highlight?: boolean }) {
  const [expanded, setExpanded] = useState(false)
  const [copied, setCopied] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [previewError, setPreviewError] = useState(false)
  const copiedTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const { toast } = useToast()
  const isDark = useIsDark()

  const isFile = clip.type === 'image' || clip.type === 'pdf'
  const content = clip.content ?? ''
  const long = !isFile && isLong(content)
  const folded = long && !expanded
  const { label, Icon } = TYPE_META[clip.type]
  const languageLabel = LANGUAGE_OPTIONS.find((o) => o.value === clip.language)?.label ?? clip.language

  // Short-lived signed URL for image and PDF previews.
  useEffect(() => {
    let active = true
    if (isFile && clip.file_path) {
      getSignedUrl(clip.file_path).then((url) => {
        if (!active) return
        if (url) setPreviewUrl(url)
        else setPreviewError(true)
      })
    }
    return () => {
      active = false
    }
  }, [isFile, clip.file_path])

  useEffect(() => () => clearTimeout(copiedTimer.current), [])

  const showCopied = () => {
    setCopied(true)
    clearTimeout(copiedTimer.current)
    copiedTimer.current = setTimeout(() => setCopied(false), 1600)
  }

  const handleCopy = async () => {
    try {
      if (!isFile) {
        await navigator.clipboard.writeText(content)
        showCopied()
      } else if (clip.type === 'image' && previewUrl) {
        if (await copyImageToClipboard(previewUrl)) {
          showCopied()
        } else {
          await navigator.clipboard.writeText(previewUrl)
          toast({
            title: 'Link copied instead',
            description: 'This browser cannot copy images, so a temporary link to it was copied.',
          })
        }
      } else if (previewUrl) {
        await navigator.clipboard.writeText(previewUrl)
        toast({ title: 'Link copied', description: 'A link to this PDF was copied. It works for 1 hour.' })
      }
    } catch {
      toast({ title: 'Could not copy', description: 'Your browser blocked the clipboard. Try again.', variant: 'destructive' })
    }
  }

  const handleDownload = async () => {
    if (!clip.file_path) return
    const { data, error } = await supabase.storage
      .from(CLIPS_BUCKET)
      .createSignedUrl(clip.file_path, 60, { download: clip.file_name || true })
    if (error || !data) {
      toast({ title: 'Download failed', description: error?.message ?? 'File not found.', variant: 'destructive' })
      return
    }
    const a = document.createElement('a')
    a.href = data.signedUrl
    a.download = clip.file_name || ''
    document.body.appendChild(a)
    a.click()
    a.remove()
  }

  const fade = folded && '[mask-image:linear-gradient(to_bottom,black_65%,transparent)]'

  return (
    <article
      className={cn(
        'group min-w-0 rounded-2xl border bg-card transition-[border-color,box-shadow] duration-200 hover:border-foreground/25',
        highlight && 'arrived'
      )}
    >
      <header className="flex items-center gap-2 py-2 pl-4 pr-2 sm:pl-5">
        <span className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="font-medium text-foreground">{clip.type === 'code' && languageLabel ? languageLabel : label}</span>
          <span aria-hidden="true">·</span>
          <time dateTime={clip.created_at} title={new Date(clip.created_at).toLocaleString()} className="truncate">
            {formatClipTime(clip.created_at)}
          </time>
        </span>

        <div className="ml-auto flex shrink-0 items-center gap-0.5">
          {clip.type !== 'pdf' && (
            <ClipAction
              tone="primary"
              alwaysShowLabel
              onClick={handleCopy}
              disabled={clip.type === 'image' && !previewUrl}
              label={copied ? 'Copied' : 'Copy'}
              icon={copied ? <Check className="h-4 w-4 text-brand" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
            />
          )}
          {isFile && (
            <ClipAction
              tone={clip.type === 'pdf' ? 'primary' : 'default'}
              alwaysShowLabel={clip.type === 'pdf'}
              onClick={handleDownload}
              label="Download"
              icon={<Download className="h-4 w-4" aria-hidden="true" />}
            />
          )}
          {clip.type === 'pdf' && (
            <ClipAction
              onClick={handleCopy}
              disabled={!previewUrl}
              label="Copy a link to this PDF (works for 1 hour)"
              icon={<Copy className="h-4 w-4" aria-hidden="true" />}
            >
              Copy link
            </ClipAction>
          )}
          {onSave && (
            <ClipAction onClick={() => onSave(clip)} label="Save to a page" icon={<Bookmark className="h-4 w-4" aria-hidden="true" />}>
              Save
            </ClipAction>
          )}
          <ClipAction
            tone="danger"
            onClick={() => onDelete(clip.id)}
            label="Delete"
            icon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
          />
        </div>
        <span aria-live="polite" className="sr-only">
          {copied ? 'Copied to your clipboard' : ''}
        </span>
      </header>

      <div className="px-4 pb-4 sm:px-5">
        {clip.type === 'text' && (
          <p className={cn('whitespace-pre-wrap break-words leading-relaxed', folded && 'max-h-48 overflow-hidden', fade)}>
            {content}
          </p>
        )}

        {clip.type === 'code' && (
          <div className={cn('overflow-hidden rounded-xl bg-muted/70', folded && 'max-h-60', fade)}>
            <SyntaxHighlighter
              language={clip.language || 'text'}
              style={isDark ? oneDark : oneLight}
              customStyle={{ margin: 0, padding: '0.875rem 1rem', background: 'transparent', fontSize: '0.875rem', overflowX: 'auto' }}
              codeTagProps={{ style: { background: 'transparent' } }}
            >
              {content}
            </SyntaxHighlighter>
          </div>
        )}

        {long && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="mt-2 rounded-md text-sm font-medium text-muted-foreground underline decoration-transparent underline-offset-4 transition-colors duration-200 hover:text-foreground hover:decoration-brand"
          >
            {expanded ? 'Show less' : 'Show all'}
          </button>
        )}

        {isFile && (
          <div className="space-y-2">
            <p className="truncate text-sm text-muted-foreground" title={clip.file_name || ''}>
              {clip.file_name}
            </p>
            {previewError ? (
              <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
                The preview could not load. Download still works if the file exists.
              </div>
            ) : !previewUrl ? (
              <div className={cn('animate-pulse rounded-xl bg-muted', clip.type === 'image' ? 'h-48' : 'h-80')} />
            ) : clip.type === 'image' ? (
              <a href={previewUrl} target="_blank" rel="noopener noreferrer" className="block w-fit rounded-xl" title="Open full size">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl}
                  alt={clip.file_name || 'Image clip'}
                  loading="lazy"
                  className="max-h-80 w-auto rounded-xl border object-contain"
                />
              </a>
            ) : (
              <iframe src={previewUrl} title={clip.file_name || 'PDF'} loading="lazy" className="h-80 w-full rounded-xl border bg-muted" />
            )}
          </div>
        )}
      </div>
    </article>
  )
}
