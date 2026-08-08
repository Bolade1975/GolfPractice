import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/schema'
import { listDrills } from '../../db/drillRepository'
import { listSessions } from '../../db/practiceSessionRepository'
import {
  comparableIncludedSessions,
  computeChangeVsPrecedingWindow,
  computeGoalSuccessRate,
  computePersonalBest,
  computeRollingAverage,
} from '../../domain/practiceProgress'
import { strings } from '../../strings'

export function ProgressSection() {
  const drills = useLiveQuery(() => listDrills(db), [])
  const [drillId, setDrillId] = useState<string>('')
  const allSessions = useLiveQuery(() => listSessions(db, { includeExcluded: true }), [])

  const drill = drills?.find((d) => d.id === drillId)

  // Group this drill's included sessions by comparisonKey, defaulting to
  // whichever group has the most recent session (typically the drill's
  // sole/default variant group).
  const groupedByKey = useMemo(() => {
    if (!allSessions || !drillId) return new Map<string, typeof allSessions>()
    const forDrill = allSessions.filter((s) => s.drillId === drillId)
    const map = new Map<string, typeof allSessions>()
    for (const s of forDrill) {
      const list = map.get(s.comparisonKey) ?? []
      list.push(s)
      map.set(s.comparisonKey, list)
    }
    return map
  }, [allSessions, drillId])

  const [selectedKey, setSelectedKey] = useState<string>('')
  const keys = Array.from(groupedByKey.keys())
  const effectiveKey = selectedKey && groupedByKey.has(selectedKey) ? selectedKey : keys[0]

  const sessionsForGroup =
    effectiveKey && allSessions ? comparableIncludedSessions(allSessions, effectiveKey) : []

  const direction = drill?.primaryMetric.direction ?? 'higherIsBetter'
  const pb = computePersonalBest(sessionsForGroup, direction)
  const avg5 = computeRollingAverage(sessionsForGroup, 5)
  const avg10 = computeRollingAverage(sessionsForGroup, 10)
  const change5 = computeChangeVsPrecedingWindow(sessionsForGroup, 5)
  const goalRate = computeGoalSuccessRate(sessionsForGroup)
  const latest = sessionsForGroup[sessionsForGroup.length - 1]

  return (
    <div>
      <h1 className="section-title">{strings.progress.title}</h1>

      <div className="field">
        <select
          className="field__select"
          value={drillId}
          onChange={(e) => {
            setDrillId(e.target.value)
            setSelectedKey('')
          }}
        >
          <option value="">{strings.progress.selectDrill}</option>
          {drills?.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </div>

      {drillId && keys.length > 1 && (
        <div className="field">
          <select
            className="field__select"
            value={effectiveKey}
            onChange={(e) => setSelectedKey(e.target.value)}
          >
            {keys.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </div>
      )}

      {drillId && sessionsForGroup.length === 0 && (
        <p className="empty-state">{strings.progress.noData}</p>
      )}

      {sessionsForGroup.length > 0 && (
        <>
          <div className="stat-grid">
            <div className="stat-tile">
              <div className="stat-tile__label">{strings.progress.latest}</div>
              <div className="stat-tile__value">{latest?.primaryResult}</div>
            </div>
            <div className="stat-tile">
              <div className="stat-tile__label">{strings.progress.personalBest}</div>
              <div className="stat-tile__value">{pb?.primaryResult}</div>
            </div>
            <div className="stat-tile">
              <div className="stat-tile__label">{strings.progress.avg5}</div>
              <div className="stat-tile__value">{avg5?.toFixed(1)}</div>
            </div>
            <div className="stat-tile">
              <div className="stat-tile__label">{strings.progress.avg10}</div>
              <div className="stat-tile__value">{avg10?.toFixed(1) ?? '–'}</div>
            </div>
            <div className="stat-tile">
              <div className="stat-tile__label">{strings.progress.changeVs5}</div>
              <div className="stat-tile__value">
                {change5 !== undefined ? change5.toFixed(1) : '–'}
              </div>
            </div>
            <div className="stat-tile">
              <div className="stat-tile__label">{strings.progress.totalSessions}</div>
              <div className="stat-tile__value">{sessionsForGroup.length}</div>
            </div>
            <div className="stat-tile">
              <div className="stat-tile__label">{strings.progress.goalSuccessRate}</div>
              <div className="stat-tile__value">
                {goalRate !== undefined ? `${Math.round(goalRate * 100)}%` : '–'}
              </div>
            </div>
          </div>

          <h2 className="section-title">{strings.history.title}</h2>
          <div className="row-list">
            {[...sessionsForGroup].reverse().map((s) => (
              <div key={s.id} className="row-list__item" style={{ cursor: 'default' }}>
                <span className="row-list__title">{s.date}</span>
                <span className="row-list__meta">{s.primaryResult}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
