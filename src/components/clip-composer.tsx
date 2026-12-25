'use client'

import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Code2, Loader2, Paperclip, Type } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { sortFiles } from '@/lib/clip-files'
import { guessLanguage, looksLikeCode } from '@/lib/detect-code'
import { cn } from '@/lib/utils'
import { ClipFormData, ClipType } from '@/types'

export const LANGUAGE_OPTIONS = [
  { value: 'javascript', label: 'JavaScript' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'python', label: 'Python' },
  { value: 'bash', label: 'Bash / Shell' },
  { value: 'json', label: 'JSON' },
  { value: 'html', label: 'HTML' },
  { value: 'css', label: 'CSS' },
  { value: 'sql', label: 'SQL' },
  { value: 'rust', label: 'Rust' },
  { value: 'go', label: 'Go' },
  { value: 'java', label: 'Java' },
  { value: 'c', label: 'C' },
  { value: 'cpp', label: 'C++' },
  { value: 'csharp', label: 'C#' },
  { value: 'php', label: 'PHP' },
  { value: 'ruby', label: 'Ruby' },
  { value: 'swift', label: 'Swift' },
  { value: 'kotlin', label: 'Kotlin' },
  { value: 'yaml', label: 'YAML' },
  { value: 'markdown', label: 'Markdown' },
  { value: 'xml', label: 'XML' },
]

const noSubscribe = () => () => {}

interface ClipComposerProps {
  // Return false when the clip was not saved, so the typed text is kept.
  onAddClip: (clip: ClipFormData) => Promise<boolean | void> | boolean | void
  onAddFiles: (files: File[], type: ClipType) => Promise<unknown> | void
  placeholder?: string
  autoFocus?: boolean
  // What is being added: "clip" on the Clipboard, "note" on a saved page.
  noun?: 'clip' | 'note'
}

// One box for everything: type or paste text and code, or attach images and
// PDFs (their kind is worked out from the file). Ctrl/Cmd+Enter adds.
export function ClipComposer({
  onAddClip,
  onAddFiles,
  placeholder = 'Paste or type something to sync…',
  autoFocus = false,
  noun = 'clip',
}: ClipComposerProps) {
  const [content, setContent] = useState('')
  const [kind, setKind] = useState<'text' | 'code'>('text')
  const [language, setLanguage] = useState('javascript')
  // Once the user picks Text or Code themselves, stop guessing for this clip.
  const [chosenByUser, setChosenByUser] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [uploading, setUploading] = useState(0)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const { toast } = useToast()

  // Which shortcut key to show. Read on the client only; the server renders "Ctrl".
  const isMac = useSyncExternalStore(
    noSubscribe,
    () => /Mac|iPhone|iPad/.test(navigator.userAgent),
    () => false
  )

  // Grow with the text, up to a limit, then scroll.
  useLayoutEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 320)}px`
  }, [content])

  const handleChange = (value: string) => {
    setContent(value)
    if (chosenByUser) return
    const code = looksLikeCode(value)
    setKind(code ? 'code' : 'text')
    if (code) setLanguage(guessLanguage(value))
  }

  const chooseKind = (next: 'text' | 'code') => {
    setChosenByUser(true)
    setKind(next)
    if (next === 'code' && content.trim()) setLanguage(guessLanguage(content))
  }

  const submit = async () => {
    const text = content.trim()
    if (!text || isSaving) {
      if (!text) textareaRef.current?.focus()
      return
    }
    setIsSaving(true)
    const result = await onAddClip({
      type: kind,
      content: text,
      language: kind === 'code' ? language : undefined,
    })
    setIsSaving(false)
    if (result === false) return
    setContent('')
    setKind('text')
    setChosenByUser(false)
    textareaRef.current?.focus()
  }

  const addFiles = async (list: FileList | null) => {
    if (!list || list.length === 0) return
    const { images, pdfs, notes } = sortFiles(list)
    notes.forEach((note) => toast({ title: 'Some files were skipped', description: note }))
    const count = images.length + pdfs.length
    if (count === 0) return
    setUploading(count)
    if (images.length > 0) await onAddFiles(images, 'image')
    if (pdfs.length > 0) await onAddFiles(pdfs, 'pdf')
    setUploading(0)
    if (fileRef.current) fileRef.current.value = ''
  }

  const canSubmit = content.trim().length > 0 && !isSaving

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
      className="rounded-2xl border bg-card shadow-sm transition-[border-color,box-shadow] duration-200 focus-within:border-foreground/40 focus-within:shadow-md"
    >
      <label htmlFor="clip-composer" className="sr-only">
        New {noun}
      </label>
      <textarea
        id="clip-composer"
        ref={textareaRef}
        value={content}
        onChange={(e) => handleChange(e.target.value)}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault()
            submit()
          }
        }}
        placeholder={placeholder}
        rows={2}
        autoFocus={autoFocus}
        spellCheck={kind === 'text'}
        className={cn(
          'block w-full resize-none bg-transparent px-4 pb-2 pt-4 text-base leading-relaxed outline-none placeholder:text-muted-foreground sm:px-5',
          kind === 'code' && 'font-mono text-[0.9375rem]'
        )}
      />

      <div className="flex flex-wrap items-center gap-2 px-3 pb-3 sm:px-4">
        <div role="group" aria-label="Clip type" className="flex rounded-full bg-muted p-0.5">
          {(
            [
              { value: 'text', label: 'Text', Icon: Type },
              { value: 'code', label: 'Code', Icon: Code2 },
            ] as const
          ).map(({ value, label, Icon }) => (
            <button
              key={value}
              type="button"
              aria-pressed={kind === value}
              onClick={() => chooseKind(value)}
              className={cn(
                'flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors duration-200',
                kind === value ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>

        {kind === 'code' && (
          <>
            <label htmlFor="clip-language" className="sr-only">
              Language
            </label>
            <select
              id="clip-language"
              value={language}
              onChange={(e) => {
                setChosenByUser(true)
                setLanguage(e.target.value)
              }}
              className="h-9 rounded-full border bg-card px-3 text-sm outline-none transition-colors hover:border-foreground/40 focus-visible:ring-2 focus-visible:ring-ring"
            >
              {LANGUAGE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </>
        )}

        <div className="ml-auto flex items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            multiple
            accept="image/*,application/pdf,.pdf"
            className="sr-only"
            id="clip-files"
            tabIndex={-1}
            onChange={(e) => addFiles(e.target.files)}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading > 0}
            className="press flex h-10 items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-colors duration-200 hover:bg-accent disabled:opacity-60"
            title="Attach images or PDFs, up to 10 MB each"
          >
            {uploading > 0 ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Paperclip className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{uploading > 0 ? `Uploading ${uploading}…` : 'Attach'}</span>
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className="press flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity duration-200 hover:opacity-90 disabled:opacity-40"
          >
            {isSaving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            Add {noun}
            <kbd className="hidden rounded border border-primary-foreground/30 px-1.5 py-0.5 font-sans text-[0.75rem] font-medium opacity-80 sm:inline">
              {isMac ? '⌘' : 'Ctrl'} ↵
            </kbd>
          </button>
        </div>
      </div>
      <span aria-live="polite" className="sr-only">
        {uploading > 0 ? `Uploading ${uploading} file${uploading === 1 ? '' : 's'}` : ''}
      </span>
    </form>
  )
}
