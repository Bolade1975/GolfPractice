import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/schema'
import {
  duplicateDrill,
  getDrill,
  setDrillArchived,
  setDrillFavorite,
} from '../../db/drillRepository'
import { strings } from '../../strings'

type DrillDetailScreenProps = {
  drillId: string
  onBack: () => void
  onStart: (drillId: string) => void
  onEdit?: (drillId: string) => void
}

export function DrillDetailScreen({ drillId, onBack, onStart, onEdit }: DrillDetailScreenProps) {
  const drill = useLiveQuery(() => getDrill(db, drillId), [drillId])
  const clubs = useLiveQuery(() => db.clubs.toArray(), [])

  if (!drill) return <p className="empty-state">{strings.common.loading}</p>

  const clubNames = drill.clubIds
    .map((id) => clubs?.find((c) => c.id === id)?.name)
    .filter((n): n is string => n !== undefined)

  return (
    <div>
      <button type="button" className="button button--small" onClick={onBack}>
        {strings.drills.backToList}
      </button>

      <h1 className="section-title">{drill.name}</h1>

      <div className="card">
        <p>{drill.description}</p>
        {clubNames.length > 0 && (
          <p className="row-list__meta">
            {strings.drills.clubs}: {clubNames.join(', ')}
          </p>
        )}
        {drill.tags.length > 0 && (
          <p className="row-list__meta">
            {strings.drills.tags}: {drill.tags.join(', ')}
          </p>
        )}
        <p className="row-list__meta">
          {drill.primaryMetric.label}
          {drill.primaryMetric.goal !== undefined
            ? ` — ${strings.drills.goal}: ${drill.primaryMetric.goal}`
            : ''}
        </p>
        {drill.variants.length > 0 && (
          <p className="row-list__meta">
            {strings.drills.variant}: {drill.variants.map((v) => v.name).join(', ')}
          </p>
        )}
      </div>

      <div className="button-row">
        <button type="button" className="button button--primary" onClick={() => onStart(drill.id)}>
          {strings.drills.start}
        </button>
        {onEdit && (
          <button type="button" className="button" onClick={() => onEdit(drill.id)}>
            {strings.drills.edit}
          </button>
        )}
        <button
          type="button"
          className="button"
          onClick={() => setDrillFavorite(db, drill.id, !drill.isFavorite)}
        >
          {drill.isFavorite ? strings.drills.favoriteOn : strings.drills.favoriteOff}
        </button>
        <button type="button" className="button" onClick={() => duplicateDrill(db, drill.id)}>
          {strings.drills.duplicate}
        </button>
        <button
          type="button"
          className="button"
          onClick={() => setDrillArchived(db, drill.id, !drill.isArchived)}
        >
          {drill.isArchived ? strings.drills.unarchive : strings.drills.archive}
        </button>
      </div>
    </div>
  )
}
