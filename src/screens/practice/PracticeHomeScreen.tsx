import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/schema'
import { listDrills } from '../../db/drillRepository'
import { listSessions } from '../../db/practiceSessionRepository'
import { strings } from '../../strings'

type PracticeHomeScreenProps = {
  onSelectDrill: (drillId: string) => void
}

export function PracticeHomeScreen({ onSelectDrill }: PracticeHomeScreenProps) {
  const favorites = useLiveQuery(() => listDrills(db, { favoritesOnly: true }), [])
  const recentSessions = useLiveQuery(() => listSessions(db, { includeExcluded: true }), [])
  const lastSession = recentSessions?.[0]

  return (
    <div>
      <h1 className="section-title">{strings.practice.title}</h1>

      {lastSession && (
        <button
          type="button"
          className="button button--primary"
          onClick={() => onSelectDrill(lastSession.drillId)}
        >
          {strings.practice.repeatLast}: {lastSession.snapshot.drillName}
        </button>
      )}

      <h2 className="section-title">{strings.practice.favorites}</h2>
      {favorites?.length === 0 && <p className="empty-state">{strings.practice.noFavorites}</p>}
      <div className="row-list">
        {favorites?.map((drill) => (
          <button
            key={drill.id}
            type="button"
            className="row-list__item"
            onClick={() => onSelectDrill(drill.id)}
          >
            <span className="row-list__title">{drill.name}</span>
            <span className="row-list__meta">{drill.category}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
