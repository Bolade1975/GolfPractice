import { useState } from 'react'
import { db } from '../../../db/schema'
import { completeSession, type SessionDraft } from '../../../db/practiceSessionRepository'
import type { MetricResult } from '../../../domain/types'
import { strings } from '../../../strings'
import { PuttingLadderGrid } from './PuttingLadderGrid'
import {
  buildInitialGridState,
  computeGridPrimaryResult,
  computeGridTotalMade,
  type PuttingGridState,
} from './puttingGridState'

type SessionEntryScreenProps = {
  draft: SessionDraft
  onDone: () => void
  onCancel: () => void
}

function computeCalculated(
  kind: string | undefined,
  primaryResult: number,
  draft: SessionDraft,
): number | undefined {
  if (kind === 'scoreToParFromStrokes') {
    const par = draft.snapshot.maxPossibleScore
    return par === undefined ? undefined : primaryResult - par
  }
  if (kind === 'avgLeavePerAttempt') {
    const balls = draft.snapshot.balls
    return !balls ? undefined : primaryResult / balls
  }
  return undefined
}

export function SessionEntryScreen({ draft, onDone, onCancel }: SessionEntryScreenProps) {
  const isFixedGrid = draft.snapshot.entryMode === 'fixedPuttingGrid'
  const [gridState, setGridState] = useState<PuttingGridState>(buildInitialGridState)
  const [primaryResult, setPrimaryResult] = useState('')
  const [secondaryValues, setSecondaryValues] = useState<Record<string, string>>({})
  const [workingNotes, setWorkingNotes] = useState('')
  const [notes, setNotes] = useState('')
  const [showMore, setShowMore] = useState(false)

  const resolvedPrimary = isFixedGrid ? computeGridPrimaryResult(gridState) : Number(primaryResult)

  async function handleSave() {
    const secondaryResults: MetricResult[] = draft.snapshot.secondaryMetrics.map((m) => {
      if (m.calculationKind) {
        const value = computeCalculated(m.calculationKind, resolvedPrimary, draft) ?? 0
        return { metricId: m.id, value }
      }
      if (isFixedGrid && m.id === 'secondary1') {
        return { metricId: m.id, value: computeGridTotalMade(gridState) }
      }
      const raw = secondaryValues[m.id]
      return { metricId: m.id, value: raw ? Number(raw) : 0 }
    })

    await completeSession(db, {
      ...draft,
      primaryResult: resolvedPrimary,
      secondaryResults,
      ...(workingNotes.trim() ? { workingNotes } : {}),
      ...(notes.trim() ? { notes } : {}),
    })
    onDone()
  }

  return (
    <div>
      <button type="button" className="button button--small" onClick={onCancel}>
        {strings.drills.backToList}
      </button>
      <h1 className="section-title">{strings.session.entryTitle}</h1>
      <div className="card">
        <p className="row-list__title">{draft.snapshot.drillName}</p>
      </div>

      {isFixedGrid ? (
        <PuttingLadderGrid state={gridState} onChange={setGridState} />
      ) : (
        <div className="field">
          <label className="field__label" htmlFor="primary-result">
            {draft.snapshot.primaryMetric.label}
            {draft.snapshot.primaryMetric.goal !== undefined
              ? ` (${strings.session.goalLabel}: ${draft.snapshot.primaryMetric.goal})`
              : ''}
          </label>
          <input
            id="primary-result"
            className="field__input"
            type="number"
            inputMode="decimal"
            value={primaryResult}
            onChange={(e) => setPrimaryResult(e.target.value)}
          />
        </div>
      )}

      {isFixedGrid && (
        <p className="row-list__meta">
          {strings.session.primaryResult}: {resolvedPrimary} ft
        </p>
      )}

      {draft.snapshot.secondaryMetrics.map((m) => {
        if (m.calculationKind) {
          const value = computeCalculated(m.calculationKind, resolvedPrimary, draft)
          return (
            <p key={m.id} className="row-list__meta">
              {m.label}: {value !== undefined ? value.toFixed(m.decimals) : '–'}
            </p>
          )
        }
        if (isFixedGrid && m.id === 'secondary1') {
          return (
            <p key={m.id} className="row-list__meta">
              {m.label}: {computeGridTotalMade(gridState)}
            </p>
          )
        }
        return (
          <div className="field" key={m.id}>
            <label className="field__label" htmlFor={`secondary-${m.id}`}>
              {m.label}
            </label>
            <input
              id={`secondary-${m.id}`}
              className="field__input"
              type="number"
              inputMode="decimal"
              value={secondaryValues[m.id] ?? ''}
              onChange={(e) => setSecondaryValues((prev) => ({ ...prev, [m.id]: e.target.value }))}
            />
          </div>
        )
      })}

      {draft.snapshot.usesWorkingNotes && (
        <div className="field">
          <label className="field__label" htmlFor="working-notes">
            {strings.session.workingNotes}
          </label>
          <textarea
            id="working-notes"
            className="field__textarea"
            value={workingNotes}
            onChange={(e) => setWorkingNotes(e.target.value)}
          />
        </div>
      )}

      <details
        className="disclosure"
        open={showMore}
        onToggle={(e) => setShowMore(e.currentTarget.open)}
      >
        <summary className="disclosure__summary">{strings.session.notes}</summary>
        <div className="disclosure__body">
          <textarea
            className="field__textarea"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
      </details>

      <button type="button" className="button button--primary" onClick={handleSave}>
        {strings.session.save}
      </button>
    </div>
  )
}
