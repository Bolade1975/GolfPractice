import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/schema'
import { createNote, getNote, updateNote } from '../../db/notesRepository'
import type { NoteCategory, NoteSource } from '../../domain/types'
import { NOTE_CATEGORIES, NOTE_SOURCES } from '../../domain/types'
import { strings } from '../../strings'

type NoteEditScreenProps = {
  noteId?: string
  onDone: (noteId?: string) => void
}

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

export function NoteEditScreen({ noteId, onDone }: NoteEditScreenProps) {
  const existing = useLiveQuery(
    () => (noteId ? getNote(db, noteId) : Promise.resolve(undefined)),
    [noteId],
  )

  const [date, setDate] = useState(today())
  const [category, setCategory] = useState<NoteCategory>('other')
  const [source, setSource] = useState<NoteSource>('ownNote')
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [loaded, setLoaded] = useState(!noteId)

  // See DrillEditScreen.tsx for why this runs during render rather than in
  // a useEffect.
  if (noteId && existing && !loaded) {
    setDate(existing.date)
    setCategory(existing.category)
    setSource(existing.source)
    setTitle(existing.title ?? '')
    setText(existing.text)
    setLoaded(true)
  }

  if (noteId && !loaded) return <p className="empty-state">{strings.common.loading}</p>

  async function handleSave() {
    const trimmedTitle = title.trim()
    if (noteId) {
      await updateNote(db, noteId, {
        date,
        category,
        source,
        text,
        ...(trimmedTitle ? { title: trimmedTitle } : { title: undefined }),
      })
      onDone(noteId)
    } else {
      const created = await createNote(db, {
        date,
        category,
        source,
        text,
        ...(trimmedTitle ? { title: trimmedTitle } : {}),
      })
      onDone(created.id)
    }
  }

  return (
    <div>
      <h1 className="section-title">{noteId ? strings.notes.edit : strings.notes.newNote}</h1>

      <div className="field">
        <label className="field__label" htmlFor="note-date">
          {strings.notes.date}
        </label>
        <input
          id="note-date"
          className="field__input"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="note-category">
          {strings.notes.category}
        </label>
        <select
          id="note-category"
          className="field__select"
          value={category}
          onChange={(e) => setCategory(e.target.value as NoteCategory)}
        >
          {NOTE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {strings.notes.categories[c]}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="note-source">
          {strings.notes.source}
        </label>
        <select
          id="note-source"
          className="field__select"
          value={source}
          onChange={(e) => setSource(e.target.value as NoteSource)}
        >
          {NOTE_SOURCES.map((s) => (
            <option key={s} value={s}>
              {strings.notes.sources[s]}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="note-title">
          {strings.notes.noteTitleLabel}
        </label>
        <input
          id="note-title"
          className="field__input"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="note-text">
          {strings.notes.text}
        </label>
        <textarea
          id="note-text"
          className="field__textarea"
          value={text}
          onChange={(e) => setText(e.target.value)}
          required
        />
      </div>

      <div className="button-row">
        <button
          type="button"
          className="button button--primary"
          disabled={text.trim().length === 0}
          onClick={handleSave}
        >
          {strings.notes.save}
        </button>
        <button type="button" className="button" onClick={() => onDone(noteId)}>
          {strings.notes.cancel}
        </button>
      </div>
    </div>
  )
}
