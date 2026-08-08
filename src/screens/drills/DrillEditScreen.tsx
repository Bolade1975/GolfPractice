import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/schema'
import { createCustomDrill, getDrill, updateDrill } from '../../db/drillRepository'
import {
  DRILL_CATEGORIES,
  DRILL_TAGS,
  type DrillCategory,
  type MetricDirection,
} from '../../domain/types'
import { strings } from '../../strings'

type DrillEditScreenProps = {
  drillId?: string
  onDone: (drillId?: string) => void
}

export function DrillEditScreen({ drillId, onDone }: DrillEditScreenProps) {
  const existing = useLiveQuery(() => (drillId ? getDrill(db, drillId) : undefined), [drillId])
  const clubs = useLiveQuery(() => db.clubs.toArray(), [])

  const [name, setName] = useState('')
  const [category, setCategory] = useState<DrillCategory>('other')
  const [description, setDescription] = useState('')
  const [clubIds, setClubIds] = useState<string[]>([])
  const [tags, setTags] = useState<string[]>([])
  const [primaryLabel, setPrimaryLabel] = useState('Result')
  const [primaryDirection, setPrimaryDirection] = useState<MetricDirection>('higherIsBetter')
  const [primaryGoal, setPrimaryGoal] = useState<string>('')
  const [showMore, setShowMore] = useState(false)
  const [loaded, setLoaded] = useState(!drillId)

  // Adjust local form state when the loaded record first becomes available —
  // done during render (not in an effect) per React's guidance for syncing
  // state to a prop/query result, avoiding an extra render-then-fix cycle.
  if (existing && !loaded) {
    setName(existing.name)
    setCategory(existing.category)
    setDescription(existing.description)
    setClubIds(existing.clubIds)
    setTags(existing.tags)
    setPrimaryLabel(existing.primaryMetric.label)
    setPrimaryDirection(existing.primaryMetric.direction)
    setPrimaryGoal(
      existing.primaryMetric.goal !== undefined ? String(existing.primaryMetric.goal) : '',
    )
    setLoaded(true)
  }

  function toggleClub(id: string) {
    setClubIds((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]))
  }

  function toggleTag(tag: string) {
    setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]))
  }

  async function handleSave() {
    const goal = primaryGoal.trim() === '' ? undefined : Number(primaryGoal)
    if (drillId && existing) {
      await updateDrill(db, drillId, {
        name,
        category,
        description,
        clubIds,
        tags,
        primaryMetric: {
          ...existing.primaryMetric,
          label: primaryLabel,
          direction: primaryDirection,
          ...(goal !== undefined ? { goal } : {}),
        },
      })
      onDone(drillId)
      return
    }
    const created = await createCustomDrill(db, {
      name,
      category,
      description,
      clubIds,
      tags,
      isFavorite: false,
      entryMode: 'generic',
      usesWorkingNotes: false,
      variants: [],
      primaryMetric: {
        id: 'primary',
        label: primaryLabel,
        unit: 'points',
        decimals: 0,
        direction: primaryDirection,
        required: true,
        ...(goal !== undefined ? { goal } : {}),
      },
      secondaryMetrics: [],
    })
    onDone(created.id)
  }

  if (drillId && !loaded) return <p className="empty-state">{strings.common.loading}</p>

  return (
    <div>
      <h1 className="section-title">{drillId ? strings.drills.edit : strings.drills.newDrill}</h1>

      <div className="field">
        <label className="field__label" htmlFor="drill-name">
          {strings.drills.name}
        </label>
        <input
          id="drill-name"
          className="field__input"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="drill-category">
          {strings.drills.category}
        </label>
        <select
          id="drill-category"
          className="field__select"
          value={category}
          onChange={(e) => setCategory(e.target.value as DrillCategory)}
        >
          {DRILL_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="drill-description">
          {strings.drills.description}
        </label>
        <textarea
          id="drill-description"
          className="field__textarea"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      <div className="field">
        <span className="field__label">
          {strings.drills.name} — {strings.drills.goal}
        </span>
        <input
          className="field__input"
          value={primaryLabel}
          onChange={(e) => setPrimaryLabel(e.target.value)}
        />
      </div>

      <div className="field">
        <select
          className="field__select"
          value={primaryDirection}
          onChange={(e) => setPrimaryDirection(e.target.value as MetricDirection)}
        >
          <option value="higherIsBetter">Higher is better</option>
          <option value="lowerIsBetter">Lower is better</option>
        </select>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="drill-goal">
          {strings.drills.goal}
        </label>
        <input
          id="drill-goal"
          className="field__input"
          type="number"
          inputMode="decimal"
          value={primaryGoal}
          onChange={(e) => setPrimaryGoal(e.target.value)}
        />
      </div>

      <details
        className="disclosure"
        open={showMore}
        onToggle={(e) => setShowMore(e.currentTarget.open)}
      >
        <summary className="disclosure__summary">{strings.drills.moreOptions}</summary>
        <div className="disclosure__body">
          <p className="field__label">{strings.drills.clubs}</p>
          <div className="button-row">
            {clubs?.map((club) => (
              <button
                key={club.id}
                type="button"
                className="button button--small"
                style={
                  clubIds.includes(club.id)
                    ? { background: 'var(--color-primary)', color: 'var(--color-primary-contrast)' }
                    : undefined
                }
                onClick={() => toggleClub(club.id)}
              >
                {club.name}
              </button>
            ))}
          </div>

          <p className="field__label">{strings.drills.tags}</p>
          <div className="button-row">
            {DRILL_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                className="button button--small"
                style={
                  tags.includes(tag)
                    ? { background: 'var(--color-primary)', color: 'var(--color-primary-contrast)' }
                    : undefined
                }
                onClick={() => toggleTag(tag)}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      </details>

      <div className="button-row">
        <button
          type="button"
          className="button button--primary"
          onClick={handleSave}
          disabled={name.trim() === ''}
        >
          {strings.drills.save}
        </button>
        <button type="button" className="button" onClick={() => onDone(drillId)}>
          {strings.drills.cancel}
        </button>
      </div>
    </div>
  )
}
