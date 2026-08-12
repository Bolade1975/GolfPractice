import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/schema'
import { listNotes, type NoteSort } from '../../db/notesRepository'
import type { NoteCategory, NoteSource } from '../../domain/types'
import { NOTE_CATEGORIES, NOTE_SOURCES } from '../../domain/types'
import { strings } from '../../strings'

type NoteListScreenProps = {
  onSelect: (noteId: string) => void
  onCreate: () => void
}

const PREVIEW_LENGTH = 60

export function NoteListScreen({ onSelect, onCreate }: NoteListScreenProps) {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<NoteCategory | ''>('')
  const [source, setSource] = useState<NoteSource | ''>('')
  const [sort, setSort] = useState<NoteSort>('newest')

  const notes = useLiveQuery(
    () =>
      listNotes(db, {
        ...(search ? { search } : {}),
        ...(category ? { category } : {}),
        ...(source ? { source } : {}),
        sort,
      }),
    [search, category, source, sort],
  )

  return (
    <div>
      <h1 className="section-title">{strings.notes.title}</h1>

      <div className="field">
        <input
          className="field__input"
          type="search"
          placeholder={strings.notes.search}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="field">
        <select
          className="field__select"
          value={category}
          onChange={(e) => setCategory(e.target.value as NoteCategory | '')}
        >
          <option value="">{strings.notes.allCategories}</option>
          {NOTE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {strings.notes.categories[c]}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <select
          className="field__select"
          value={source}
          onChange={(e) => setSource(e.target.value as NoteSource | '')}
        >
          <option value="">{strings.notes.allSources}</option>
          {NOTE_SOURCES.map((s) => (
            <option key={s} value={s}>
              {strings.notes.sources[s]}
            </option>
          ))}
        </select>
      </div>

      <div className="button-row" style={{ marginBottom: 'var(--space-3)' }}>
        <button type="button" className="button button--primary" onClick={onCreate}>
          {strings.notes.newNote}
        </button>
        <button
          type="button"
          className="button button--small"
          aria-pressed={sort === 'newest'}
          onClick={() => setSort('newest')}
        >
          {strings.notes.sortNewest}
        </button>
        <button
          type="button"
          className="button button--small"
          aria-pressed={sort === 'oldest'}
          onClick={() => setSort('oldest')}
        >
          {strings.notes.sortOldest}
        </button>
      </div>

      {notes?.length === 0 && <p className="empty-state">{strings.notes.noNotes}</p>}

      <div className="row-list">
        {notes?.map((note) => {
          const preview =
            note.title && note.title.trim().length > 0
              ? note.title
              : note.text.length > PREVIEW_LENGTH
                ? `${note.text.slice(0, PREVIEW_LENGTH)}…`
                : note.text
          return (
            <button
              key={note.id}
              type="button"
              className="row-list__item"
              onClick={() => onSelect(note.id)}
            >
              <span className="row-list__title">{preview}</span>
              <span className="row-list__meta">
                {note.date} · {strings.notes.categories[note.category]} ·{' '}
                {strings.notes.sources[note.source]}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
