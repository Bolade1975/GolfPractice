import type { GolfPracticeDB } from './schema'
import { generateId } from '../domain/id'
import type { Note, NoteCategory, NoteSource } from '../domain/types'

function nowIso(): string {
  return new Date().toISOString()
}

export type NoteSort = 'newest' | 'oldest'

export type ListNotesFilter = {
  category?: NoteCategory
  source?: NoteSource
  search?: string
  sort?: NoteSort
}

export async function listNotes(db: GolfPracticeDB, filter: ListNotesFilter = {}): Promise<Note[]> {
  let notes = await db.notes.toArray()
  if (filter.category) notes = notes.filter((n) => n.category === filter.category)
  if (filter.source) notes = notes.filter((n) => n.source === filter.source)
  if (filter.search) {
    const q = filter.search.toLowerCase()
    notes = notes.filter(
      (n) => (n.title ?? '').toLowerCase().includes(q) || n.text.toLowerCase().includes(q),
    )
  }
  const sort = filter.sort ?? 'newest'
  notes = notes.slice().sort((a, b) => {
    const dateCompare = a.date.localeCompare(b.date)
    const primary = dateCompare !== 0 ? dateCompare : a.createdAt.localeCompare(b.createdAt)
    return sort === 'newest' ? -primary : primary
  })
  return notes
}

export async function getNote(db: GolfPracticeDB, id: string): Promise<Note | undefined> {
  return db.notes.get(id)
}

export async function createNote(
  db: GolfPracticeDB,
  input: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<Note> {
  const now = nowIso()
  const note: Note = {
    ...input,
    id: generateId(),
    createdAt: now,
    updatedAt: now,
  }
  await db.notes.add(note)
  return note
}

/** Never touches id/createdAt. A `title` explicitly set to undefined clears
 * it (removes the key), rather than being rejected — lets edit screens pass
 * `title: undefined` to represent "no title" without extra ceremony. */
export async function updateNote(
  db: GolfPracticeDB,
  id: string,
  changes: Partial<Omit<Note, 'id' | 'createdAt' | 'title'>> & { title?: string | undefined },
): Promise<Note> {
  const existing = await db.notes.get(id)
  if (!existing) throw new Error(`Note ${id} not found`)
  const { title: titleChange, ...restChanges } = changes
  const updated: Note = { ...existing, ...restChanges, updatedAt: nowIso() }
  if ('title' in changes) {
    if (titleChange === undefined) {
      delete updated.title
    } else {
      updated.title = titleChange
    }
  }
  await db.notes.put(updated)
  return updated
}

export async function deleteNote(db: GolfPracticeDB, id: string): Promise<void> {
  await db.notes.delete(id)
}
