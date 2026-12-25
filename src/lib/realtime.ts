import { supabase } from './supabase'
import { useStore } from './store'
import { Clip, SavedNote } from '@/types'

// Why deletes have their own listener: on a table with row-level security,
// Supabase sends a DELETE event with only the row's id in `old`, so a
// `user_id` filter never matches it and filtered subscriptions never hear
// about deletes. The delete listeners below are unfiltered. Supabase does not
// apply RLS to deletes, so they also receive the ids (and nothing else) of
// other users' deleted rows; those ids are not in this tab's store and are
// ignored.

// 'unavailable': connected, but Supabase refused to send changes for the table
// (Realtime is not turned on for it; see migration 006).
export type SyncStatus = 'connecting' | 'live' | 'reconnecting' | 'offline' | 'unavailable'

// Subscribe to clips changes for the current user. onStatus reports the real
// state of the live connection, for the "Live" indicator.
export const subscribeToClips = (userId: string, onStatus?: (status: SyncStatus) => void) => {
  let refused = false
  const channel = supabase
    .channel(`clips:user_id=eq.${userId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'clips',
        filter: `user_id=eq.${userId}`,
      },
      (payload) => {
        const clip = payload.new as Clip
        
        switch (payload.eventType) {
          case 'INSERT':
            useStore.getState().addClip(clip)
            break
          case 'UPDATE':
            useStore.getState().updateClip(clip.id, clip)
            break
        }
      }
    )
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'clips' }, (payload) => {
      const id = (payload.old as { id?: string }).id
      const { clips, removeClip } = useStore.getState()
      if (id && clips.clips.some((c) => c.id === id)) removeClip(id)
    })
    // Joining the channel can succeed while the table subscription fails; that
    // failure arrives as a separate system message.
    .on('system', {}, (payload: { status?: string; extension?: string }) => {
      if (payload?.status === 'error') {
        refused = true
        onStatus?.('unavailable')
      }
    })
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') onStatus?.(refused ? 'unavailable' : 'live')
      else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') onStatus?.('reconnecting')
      else if (status === 'CLOSED') onStatus?.('offline')
    })

  return channel
}

// Subscribe to saved notes changes for the current user
export const subscribeToSavedNotes = (userId: string) => {
  const channel = supabase
    .channel(`saved_notes:user_id=eq.${userId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'saved_notes',
        filter: `user_id=eq.${userId}`,
      },
      (payload) => {
        const note = payload.new as SavedNote
        
        switch (payload.eventType) {
          case 'INSERT':
            useStore.getState().addSavedNote(note)
            break
          case 'UPDATE': {
            // Trash and restore are updates of deleted_at, not deletes.
            const { savedPages, removeSavedNote, updateSavedNote, addSavedNote } = useStore.getState()
            if (note.deleted_at) removeSavedNote(note.id)
            else if (savedPages.notes.some((n) => n.id === note.id)) updateSavedNote(note.id, note)
            else addSavedNote(note)
            break
          }
        }
      }
    )
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'saved_notes' }, (payload) => {
      const id = (payload.old as { id?: string }).id
      const { savedPages, removeSavedNote } = useStore.getState()
      if (id && savedPages.notes.some((n) => n.id === id)) removeSavedNote(id)
    })
    .subscribe()

  return channel
}

// Unsubscribe from all channels
export const unsubscribeFromAll = () => {
  supabase.removeAllChannels()
}