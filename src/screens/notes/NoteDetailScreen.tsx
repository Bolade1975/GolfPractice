import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/schema'
import { deleteNote, getNote } from '../../db/notesRepository'
import { strings } from '../../strings'

type NoteDetailScreenProps = {
  noteId: string
  onBack: () => void
  onEdit: (noteId: string) => void
  onDeleted: () => void
}

export function NoteDetailScreen({ noteId, onBack, onEdit, onDeleted }: NoteDetailScreenProps) {
  const note = useLiveQuery(() => getNote(db, noteId), [noteId])
  const [confirmDelete, setConfirmDelete] = useState(false)

  if (!note) return <p className="empty-state">{strings.common.loading}</p>

  async function handleDelete() {
    await deleteNote(db, noteId)
    onDeleted()
  }

  return (
    <div>
      <button type="button" className="button button--small" onClick={onBack}>
        {strings.notes.backToList}
      </button>
      <h1 className="section-title">
        {strings.notes.categories[note.category]} · {strings.notes.sources[note.source]}
      </h1>
      <div className="card">
        <p className="row-list__meta">{note.date}</p>
        {note.title && <p className="row-list__title">{note.title}</p>}
        <p>{note.text}</p>
        <p className="row-list__meta">
          {strings.notes.created}: {new Date(note.createdAt).toLocaleString()}
        </p>
        <p className="row-list__meta">
          {strings.notes.updated}: {new Date(note.updatedAt).toLocaleString()}
        </p>
      </div>
      <div className="button-row">
        <button type="button" className="button button--primary" onClick={() => onEdit(note.id)}>
          {strings.notes.edit}
        </button>
        {confirmDelete ? (
          <button type="button" className="button button--danger" onClick={handleDelete}>
            {strings.notes.delete}?
          </button>
        ) : (
          <button
            type="button"
            className="button button--danger"
            onClick={() => setConfirmDelete(true)}
          >
            {strings.notes.delete}
          </button>
        )}
      </div>
    </div>
  )
}
