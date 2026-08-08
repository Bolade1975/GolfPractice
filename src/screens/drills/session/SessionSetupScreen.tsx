import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../../db/schema'
import { getDrill } from '../../../db/drillRepository'
import { startSessionDraft, type SessionDraft } from '../../../db/practiceSessionRepository'
import { strings } from '../../../strings'

type SessionSetupScreenProps = {
  drillId: string
  onBack: () => void
  onStart: (draft: SessionDraft) => void
}

export function SessionSetupScreen({ drillId, onBack, onStart }: SessionSetupScreenProps) {
  const drill = useLiveQuery(() => getDrill(db, drillId), [drillId])
  const [variantId, setVariantId] = useState<string | undefined>(undefined)

  if (!drill) return <p className="empty-state">{strings.common.loading}</p>

  const effectiveVariantId = variantId ?? drill.defaultVariantId ?? drill.variants[0]?.id

  async function handleStart() {
    const draft = await startSessionDraft(db, {
      drillId,
      ...(effectiveVariantId !== undefined ? { variantId: effectiveVariantId } : {}),
    })
    onStart(draft)
  }

  return (
    <div>
      <button type="button" className="button button--small" onClick={onBack}>
        {strings.drills.backToList}
      </button>
      <h1 className="section-title">{strings.session.setupTitle}</h1>
      <div className="card">
        <p className="row-list__title">{drill.name}</p>
        <p>{drill.description}</p>
      </div>

      {drill.variants.length > 0 && (
        <div className="field">
          <label className="field__label" htmlFor="variant-select">
            {strings.drills.variant}
          </label>
          <select
            id="variant-select"
            className="field__select"
            value={effectiveVariantId}
            onChange={(e) => setVariantId(e.target.value)}
          >
            {drill.variants.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <button type="button" className="button button--primary" onClick={handleStart}>
        {strings.session.startSession}
      </button>
    </div>
  )
}
