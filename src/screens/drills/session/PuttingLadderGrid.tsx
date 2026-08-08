import { FIXED_PUTTING_GRID_DISTRIBUTION } from '../../../domain/practiceSeedData'
import { strings } from '../../../strings'
import type { PuttingGridState } from './puttingGridState'

type PuttingLadderGridProps = {
  state: PuttingGridState
  onChange: (state: PuttingGridState) => void
}

export function PuttingLadderGrid({ state, onChange }: PuttingLadderGridProps) {
  function toggle(rowIndex: number, chipIndex: number) {
    const next = state.map((row, r) =>
      r === rowIndex ? row.map((v, c) => (c === chipIndex ? !v : v)) : row,
    )
    onChange(next)
  }

  return (
    <div>
      <p className="field__label">{strings.session.puttingGridInstructions}</p>
      <div className="putting-grid">
        {FIXED_PUTTING_GRID_DISTRIBUTION.map((row, rowIndex) => (
          <div className="putting-grid__row" key={row.feet}>
            <span className="putting-grid__row-label">{row.feet} ft</span>
            {Array.from({ length: row.count }).map((_, chipIndex) => {
              const made = state[rowIndex]?.[chipIndex] ?? false
              return (
                <button
                  key={chipIndex}
                  type="button"
                  className="putting-grid__chip"
                  data-made={made}
                  aria-pressed={made}
                  onClick={() => toggle(rowIndex, chipIndex)}
                />
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
