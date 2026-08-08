import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/schema'
import { getSession, updateSession } from '../../db/practiceSessionRepository'
import { strings } from '../../strings'

type EditSessionScreenProps = {
  sessionId: string
  onDone: () => void
}

export function EditSessionScreen({ sessionId, onDone }: EditSessionScreenProps) {
  const session = useLiveQuery(() => getSession(db, sessionId), [sessionId])
  const [primaryResult, setPrimaryResult] = useState('')
  const [notes, setNotes] = useState('')
  const [loaded, setLoaded] = useState(false)

  // See DrillEditScreen.tsx for why this runs during render rather than in
  // a useEffect.
  if (session && !loaded) {
    setPrimaryResult(String(session.primaryResult))
    setNotes(session.notes ?? '')
    setLoaded(true)
  }

  if (!session || !loaded) return <p className="empty-state">{strings.common.loading}</p>

  async function handleSave() {
    await updateSession(db, sessionId, {
      primaryResult: Number(primaryResult),
      ...(notes.trim() ? { notes } : {}),
    })
    onDone()
  }

  return (
    <div>
      <h1 className="section-title">{strings.history.editResult}</h1>
      <div className="field">
        <label className="field__label" htmlFor="edit-primary">
          {session.snapshot.primaryMetric.label}
        </label>
        <input
          id="edit-primary"
          className="field__input"
          type="number"
          inputMode="decimal"
          value={primaryResult}
          onChange={(e) => setPrimaryResult(e.target.value)}
        />
      </div>
      <div className="field">
        <label className="field__label" htmlFor="edit-notes">
          {strings.session.notes}
        </label>
        <textarea
          id="edit-notes"
          className="field__textarea"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>
      <div className="button-row">
        <button type="button" className="button button--primary" onClick={handleSave}>
          {strings.drills.save}
        </button>
        <button type="button" className="button" onClick={onDone}>
          {strings.drills.cancel}
        </button>
      </div>
    </div>
  )
}
