import { SavedNote } from '@/types'

// One line that names a note: a file's name, or the first line of its text.
export function noteLabel(note: Pick<SavedNote, 'type' | 'content' | 'file_name'>, max = 80) {
  if (note.type === 'image' || note.type === 'pdf') return note.file_name || (note.type === 'pdf' ? 'PDF' : 'Image')
  const line = (note.content ?? '').split('\n').find((l) => l.trim())?.trim() ?? ''
  if (!line) return '(empty note)'
  return line.length > max ? `${line.slice(0, max - 1)}…` : line
}
