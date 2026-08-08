import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/schema'
import { listDrills } from '../../db/drillRepository'
import type { DrillCategory } from '../../domain/types'
import { DRILL_CATEGORIES } from '../../domain/types'
import { groupByCategory } from '../../domain/drillGrouping'
import { strings } from '../../strings'

type DrillListScreenProps = {
  onSelect: (drillId: string) => void
  onCreate: () => void
}

export function DrillListScreen({ onSelect, onCreate }: DrillListScreenProps) {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<DrillCategory | ''>('')
  const [showArchived, setShowArchived] = useState(false)

  const drills = useLiveQuery(
    () =>
      listDrills(db, {
        ...(search ? { search } : {}),
        ...(category ? { category } : {}),
        includeArchived: showArchived,
      }),
    [search, category, showArchived],
  )

  const groups = useMemo(() => groupByCategory(drills ?? []), [drills])

  return (
    <div>
      <h1 className="section-title">{strings.drills.title}</h1>

      <div className="field">
        <input
          className="field__input"
          type="search"
          placeholder={strings.drills.search}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="field">
        <select
          className="field__select"
          value={category}
          onChange={(e) => setCategory(e.target.value as DrillCategory | '')}
        >
          <option value="">{strings.drills.allCategories}</option>
          {DRILL_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="button-row" style={{ marginBottom: 'var(--space-3)' }}>
        <button type="button" className="button button--primary" onClick={onCreate}>
          {strings.drills.newDrill}
        </button>
        <button
          type="button"
          className="button button--small"
          onClick={() => setShowArchived((v) => !v)}
        >
          {showArchived ? strings.drills.hideArchived : strings.drills.showArchived}
        </button>
      </div>

      {drills?.length === 0 && <p className="empty-state">{strings.drills.noDrills}</p>}

      {groups.map((group) => (
        <section key={group.category} className="drill-group">
          <h2 className="drill-group__heading">{group.label}</h2>
          <div className="row-list">
            {group.drills.map((drill) => (
              <button
                key={drill.id}
                type="button"
                className="row-list__item"
                onClick={() => onSelect(drill.id)}
              >
                <span className="row-list__title">
                  {drill.isFavorite ? '★ ' : ''}
                  {drill.name}
                  {drill.isArchived && <span className="badge">{strings.drills.archived}</span>}
                </span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
