import { useState } from 'react'
import { NoteListScreen } from './NoteListScreen'
import { NoteDetailScreen } from './NoteDetailScreen'
import { NoteEditScreen } from './NoteEditScreen'

type Mode =
  { view: 'list' } | { view: 'detail'; noteId: string } | { view: 'edit'; noteId?: string }

export function NotesSection() {
  const [mode, setMode] = useState<Mode>({ view: 'list' })

  if (mode.view === 'detail') {
    return (
      <NoteDetailScreen
        noteId={mode.noteId}
        onBack={() => setMode({ view: 'list' })}
        onEdit={(noteId) => setMode({ view: 'edit', noteId })}
        onDeleted={() => setMode({ view: 'list' })}
      />
    )
  }

  if (mode.view === 'edit') {
    return (
      <NoteEditScreen
        {...(mode.noteId !== undefined ? { noteId: mode.noteId } : {})}
        onDone={(noteId) => setMode(noteId ? { view: 'detail', noteId } : { view: 'list' })}
      />
    )
  }

  return (
    <NoteListScreen
      onSelect={(noteId) => setMode({ view: 'detail', noteId })}
      onCreate={() => setMode({ view: 'edit' })}
    />
  )
}
