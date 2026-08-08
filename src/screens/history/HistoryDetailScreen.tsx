import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/schema'
import { getSession } from '../../db/practiceSessionRepository'
import { computeGoalAchieved } from '../../domain/practiceGoals'
import { strings } from '../../strings'

type HistoryDetailScreenProps = {
  sessionId: string
  onBack: () => void
  onEdit: (sessionId: string) => void
}

// Renders exclusively from session.snapshot — never a live getDrill() lookup
// — so a later edit to the live drill can never repaint this historical view.
export function HistoryDetailScreen({ sessionId, onBack, onEdit }: HistoryDetailScreenProps) {
  const session = useLiveQuery(() => getSession(db, sessionId), [sessionId])

  if (!session) return <p className="empty-state">{strings.common.loading}</p>

  const achieved = computeGoalAchieved(session)

  return (
    <div>
      <button type="button" className="button button--small" onClick={onBack}>
        {strings.drills.backToList}
      </button>
      <h1 className="section-title">{session.snapshot.drillName}</h1>
      <div className="card">
        <p className="row-list__meta">
          {session.date} {session.time}
        </p>
        <p>
          {session.snapshot.primaryMetric.label}: <strong>{session.primaryResult}</strong>{' '}
          {session.snapshot.primaryMetric.unit}
        </p>
        {achieved !== undefined && (
          <p>{achieved ? strings.history.goalAchieved : strings.history.goalMissed}</p>
        )}
        {session.secondaryResults.map((r) => {
          const def = session.snapshot.secondaryMetrics.find((m) => m.id === r.metricId)
          return (
            <p key={r.metricId} className="row-list__meta">
              {def?.label ?? r.metricId}: {r.value}
            </p>
          )
        })}
        {session.workingNotes && (
          <p className="row-list__meta">
            {strings.session.workingNotes}: {session.workingNotes}
          </p>
        )}
        {session.notes && (
          <p className="row-list__meta">
            {strings.session.notes}: {session.notes}
          </p>
        )}
        {session.snapshot.scoringNotes && (
          <p className="row-list__meta">{session.snapshot.scoringNotes}</p>
        )}
      </div>
      <button type="button" className="button button--primary" onClick={() => onEdit(session.id)}>
        {strings.history.editResult}
      </button>
    </div>
  )
}
