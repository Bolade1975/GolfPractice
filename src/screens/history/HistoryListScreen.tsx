import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/schema'
import { deleteSession, listSessions, setSessionExcluded } from '../../db/practiceSessionRepository'
import { computeGoalAchieved } from '../../domain/practiceGoals'
import { strings } from '../../strings'

type HistoryListScreenProps = {
  onSelect: (sessionId: string) => void
}

type Confirm = { sessionId: string } | null

export function HistoryListScreen({ onSelect }: HistoryListScreenProps) {
  const sessions = useLiveQuery(() => listSessions(db, { includeExcluded: true }), [])
  const [confirm, setConfirm] = useState<Confirm>(null)

  return (
    <div>
      <h1 className="section-title">{strings.history.title}</h1>
      {sessions?.length === 0 && <p className="empty-state">{strings.history.empty}</p>}
      <div className="row-list">
        {sessions?.map((session) => {
          const achieved = computeGoalAchieved(session)
          const variantName = session.snapshot.selectedVariant?.name
          return (
            <div
              key={session.id}
              className="row-list__item row-list__item--compact"
              style={{ cursor: 'default' }}
            >
              <button type="button" onClick={() => onSelect(session.id)} className="row-list__link">
                <span className="row-list__title-row">
                  <span className="row-list__title row-list__title--truncate">
                    {session.snapshot.drillName}
                  </span>
                  {variantName && <span className="row-list__variant">({variantName})</span>}
                  {session.excludedFromStats && (
                    <span className="badge">{strings.history.excludedBadge}</span>
                  )}
                  {achieved === true && <span className="badge badge--success">✓</span>}
                  {achieved === false && <span className="badge badge--warning">✕</span>}
                </span>
                <span className="row-list__meta">
                  {session.date} · {session.primaryResult} {session.snapshot.primaryMetric.unit}
                </span>
              </button>
              <div className="button-row button-row--compact">
                <button
                  type="button"
                  className="button button--small"
                  aria-label={
                    session.excludedFromStats
                      ? strings.history.includeAriaLabel
                      : strings.history.excludeAriaLabel
                  }
                  onClick={() => setSessionExcluded(db, session.id, !session.excludedFromStats)}
                >
                  {session.excludedFromStats ? strings.history.include : strings.history.exclude}
                </button>
                {confirm?.sessionId === session.id ? (
                  <button
                    type="button"
                    className="button button--small button--danger"
                    aria-label={strings.history.deleteAriaLabel}
                    onClick={async () => {
                      await deleteSession(db, session.id)
                      setConfirm(null)
                    }}
                  >
                    {strings.history.delete}?
                  </button>
                ) : (
                  <button
                    type="button"
                    className="button button--small button--danger"
                    aria-label={strings.history.deleteAriaLabel}
                    onClick={() => setConfirm({ sessionId: session.id })}
                  >
                    {strings.history.delete}
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
