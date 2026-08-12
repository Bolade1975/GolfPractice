import { beforeEach, describe, expect, it } from 'vitest'
import { GolfPracticeDB } from './schema'
import { createNote, deleteNote, getNote, listNotes, updateNote } from './notesRepository'

describe('notesRepository', () => {
  let db: GolfPracticeDB

  beforeEach(() => {
    db = new GolfPracticeDB(`test-notes-${Math.random()}`)
  })

  it('creates a note with a generated id and timestamps', async () => {
    const note = await createNote(db, {
      date: '2026-03-01',
      category: 'putting',
      source: 'ownNote',
      text: 'Keep the putter face square through impact.',
    })
    expect(note.id).toBeTruthy()
    expect(note.createdAt).toBeTruthy()
    expect(note.updatedAt).toBe(note.createdAt)
    expect(await db.notes.get(note.id)).toEqual(note)
  })

  it('getNote returns undefined for a missing id', async () => {
    expect(await getNote(db, 'ghost')).toBeUndefined()
  })

  it('lists all notes', async () => {
    await createNote(db, {
      date: '2026-03-01',
      category: 'putting',
      source: 'ownNote',
      text: 'Note A',
    })
    await createNote(db, {
      date: '2026-03-02',
      category: 'irons',
      source: 'proInput',
      text: 'Note B',
    })
    const notes = await listNotes(db)
    expect(notes).toHaveLength(2)
  })

  it('filters by category', async () => {
    await createNote(db, {
      date: '2026-03-01',
      category: 'putting',
      source: 'ownNote',
      text: 'Putting note',
    })
    await createNote(db, {
      date: '2026-03-02',
      category: 'irons',
      source: 'ownNote',
      text: 'Irons note',
    })
    const notes = await listNotes(db, { category: 'irons' })
    expect(notes).toHaveLength(1)
    expect(notes[0]!.text).toBe('Irons note')
  })

  it('filters by source', async () => {
    await createNote(db, {
      date: '2026-03-01',
      category: 'putting',
      source: 'proFeedback',
      text: 'Pro says keep it low',
    })
    await createNote(db, {
      date: '2026-03-02',
      category: 'putting',
      source: 'ownNote',
      text: 'My own thought',
    })
    const notes = await listNotes(db, { source: 'proFeedback' })
    expect(notes).toHaveLength(1)
    expect(notes[0]!.text).toBe('Pro says keep it low')
  })

  it('search matches title and text case-insensitively', async () => {
    await createNote(db, {
      date: '2026-03-01',
      category: 'putting',
      source: 'ownNote',
      title: 'Tempo drill',
      text: 'Count one-two on the backswing.',
    })
    await createNote(db, {
      date: '2026-03-02',
      category: 'irons',
      source: 'ownNote',
      text: 'Ball position check.',
    })
    expect(await listNotes(db, { search: 'TEMPO' })).toHaveLength(1)
    expect(await listNotes(db, { search: 'ball position' })).toHaveLength(1)
    expect(await listNotes(db, { search: 'nonexistent' })).toHaveLength(0)
  })

  it('sorts newest first by default, tie-broken by createdAt', async () => {
    const a = await createNote(db, {
      date: '2026-03-01',
      category: 'putting',
      source: 'ownNote',
      text: 'Earlier date',
    })
    const b = await createNote(db, {
      date: '2026-03-05',
      category: 'putting',
      source: 'ownNote',
      text: 'Later date',
    })
    const notes = await listNotes(db, { sort: 'newest' })
    expect(notes.map((n) => n.id)).toEqual([b.id, a.id])

    const oldest = await listNotes(db, { sort: 'oldest' })
    expect(oldest.map((n) => n.id)).toEqual([a.id, b.id])
  })

  it('updates a note without touching id/createdAt', async () => {
    const note = await createNote(db, {
      date: '2026-03-01',
      category: 'putting',
      source: 'ownNote',
      text: 'Original text',
    })
    const updated = await updateNote(db, note.id, { text: 'Updated text' })
    expect(updated.id).toBe(note.id)
    expect(updated.createdAt).toBe(note.createdAt)
    expect(updated.text).toBe('Updated text')
    expect(updated.updatedAt).not.toBe(note.createdAt)
  })

  it('updateNote throws for a missing note', async () => {
    await expect(updateNote(db, 'ghost', { text: 'x' })).rejects.toThrow()
  })

  it('deletes a note', async () => {
    const note = await createNote(db, {
      date: '2026-03-01',
      category: 'putting',
      source: 'ownNote',
      text: 'To be deleted',
    })
    await deleteNote(db, note.id)
    expect(await getNote(db, note.id)).toBeUndefined()
  })
})
