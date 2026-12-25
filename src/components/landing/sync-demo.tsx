'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import styles from './sync-demo.module.css'

// A self-contained imitation of ClipSync's core loop: type on the "phone",
// send, and the clip lands at the top of the "laptop" list. It runs entirely
// in the browser; nothing is stored or sent.

type Kind = 'text' | 'code'

interface DemoClip {
  id: number
  kind: Kind
  language?: string
  body: string
  sample?: boolean
}

const LANGUAGES = ['JavaScript', 'Python', 'SQL', 'Bash/Shell']

const INITIAL: DemoClip[] = [
  { id: 2, kind: 'text', body: 'Gate B14, boarding 18:40', sample: true },
  {
    id: 1,
    kind: 'code',
    language: 'Bash/Shell',
    body: 'git switch -c fix/login-redirect',
    sample: true,
  },
]

export function SyncDemo() {
  const [clips, setClips] = useState<DemoClip[]>(INITIAL)
  const [kind, setKind] = useState<Kind>('text')
  const [language, setLanguage] = useState(LANGUAGES[0])
  const [draft, setDraft] = useState('Meet at the north entrance, 10:15')
  const [copiedId, setCopiedId] = useState<number | null>(null)
  const [announce, setAnnounce] = useState('')

  const composeRef = useRef<HTMLTextAreaElement>(null)
  const listRef = useRef<HTMLOListElement>(null)
  const sourceRect = useRef<DOMRect | null>(null)
  const lastSent = useRef<number | null>(null)
  const nextId = useRef(3)

  // Fly the new clip from the compose box to its place in the list.
  useLayoutEffect(() => {
    const id = lastSent.current
    const from = sourceRect.current
    if (id == null || !from || !listRef.current) return
    lastSent.current = null

    const el = listRef.current.querySelector<HTMLElement>(`[data-id="${id}"]`)
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const to = el.getBoundingClientRect()
    const dx = from.left - to.left
    const dy = from.top - to.top
    const sx = Math.max(0.4, Math.min(1.6, from.width / to.width))
    el.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(${sx}, 1)`, transformOrigin: 'top left', opacity: 0.4 },
        { transform: 'none', transformOrigin: 'top left', opacity: 1 },
      ],
      { duration: 560, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
    )
  }, [clips])

  const send = () => {
    const body = draft.trim()
    if (!body) return
    sourceRect.current = composeRef.current?.getBoundingClientRect() ?? null
    const id = nextId.current++
    lastSent.current = id
    setClips((prev) =>
      [{ id, kind, language: kind === 'code' ? language : undefined, body }, ...prev].slice(0, 5),
    )
    setDraft('')
    setAnnounce(`Arrived on the laptop: ${body.slice(0, 60)}`)
  }

  const copy = async (clip: DemoClip) => {
    try {
      await navigator.clipboard.writeText(clip.body)
      setCopiedId(clip.id)
      setAnnounce('Copied to your clipboard')
      window.setTimeout(() => setCopiedId((c) => (c === clip.id ? null : c)), 1600)
    } catch {
      setAnnounce('Your browser blocked copying here')
    }
  }

  return (
    <div className={styles.demo}>
      <div className={styles.phone}>
        <p className={styles.deviceLabel}>Your phone</p>
        <form
          className={styles.compose}
          onSubmit={(e) => {
            e.preventDefault()
            send()
          }}
        >
          <div className={styles.kindSwitch} role="group" aria-label="Kind of clip">
            {(['text', 'code'] as Kind[]).map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={kind === k}
                className={styles.kindOption}
                onClick={() => setKind(k)}
              >
                {k === 'text' ? 'Text' : 'Code'}
              </button>
            ))}
          </div>

          {kind === 'code' && (
            <label className={styles.field}>
              <span>Language</span>
              <select value={language} onChange={(e) => setLanguage(e.target.value)}>
                {LANGUAGES.map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </label>
          )}

          <label className={styles.field}>
            <span>{kind === 'code' ? 'Paste some code' : 'Type or paste anything'}</span>
            <textarea
              ref={composeRef}
              value={draft}
              maxLength={400}
              rows={4}
              data-code={kind === 'code'}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault()
                  send()
                }
              }}
            />
          </label>

          <div className={styles.sendRow}>
            <span className={styles.hint}>Ctrl+Enter also sends</span>
            <button type="submit" className={styles.send} disabled={!draft.trim()}>
              Send to laptop
            </button>
          </div>
        </form>
      </div>

      <div className={styles.laptop}>
        <div className={styles.laptopBar}>
          <p className={styles.deviceLabel}>Your laptop</p>
          <span className={styles.liveDot}>Clipboard</span>
        </div>
        <ol ref={listRef} className={styles.list} aria-label="Laptop clipboard">
          {clips.map((clip) => (
            <li key={clip.id} data-id={clip.id} className={styles.item} data-new={!clip.sample}>
              <div className={styles.itemMeta}>
                <span>
                  {clip.kind === 'code' ? clip.language : 'Text'}
                  {clip.sample ? ' · sample' : ' · just now'}
                </span>
                <button type="button" className={styles.copy} onClick={() => copy(clip)}>
                  {copiedId === clip.id ? 'Copied' : 'Copy'}
                </button>
              </div>
              {clip.kind === 'code' ? (
                <pre className={styles.code}>{clip.body}</pre>
              ) : (
                <p className={styles.text}>{clip.body}</p>
              )}
            </li>
          ))}
        </ol>
      </div>

      <p className={styles.srOnly} aria-live="polite">
        {announce}
      </p>
    </div>
  )
}
