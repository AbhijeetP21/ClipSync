import { create } from 'zustand'

// Delete with undo. Clips are hidden at once and only really deleted after
// UNDO_MS, so an Undo in that window costs nothing. The state lives outside any
// component, so a pending delete still runs if the user moves to another page.
// If the tab is closed inside the window, the delete never runs and the clips
// stay: the safe way to fail.
export const UNDO_MS = 5000

interface PendingDeletes {
  ids: Set<string>
  hide: (ids: string[]) => void
  unhide: (ids: string[]) => void
}

export const usePendingDeletes = create<PendingDeletes>()((set) => ({
  ids: new Set(),
  hide: (ids) => set((s) => ({ ids: new Set([...s.ids, ...ids]) })),
  unhide: (ids) =>
    set((s) => {
      const next = new Set(s.ids)
      ids.forEach((id) => next.delete(id))
      return { ids: next }
    }),
}))

// Hide the clips now and run `commit` after the undo window. Returns undo().
export function scheduleDelete(ids: string[], commit: (ids: string[]) => Promise<unknown>) {
  const { hide, unhide } = usePendingDeletes.getState()
  hide(ids)
  let done = false
  const timer = setTimeout(async () => {
    done = true
    await commit(ids)
    unhide(ids)
  }, UNDO_MS)

  return () => {
    if (done) return
    clearTimeout(timer)
    unhide(ids)
  }
}
