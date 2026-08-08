import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/schema'
import {
  archiveClub,
  createCustomClub,
  findDrillsReferencingClub,
  listClubs,
  reorderClubs,
  setClubInBag,
  unarchiveClub,
} from '../../db/clubRepository'
import { strings } from '../../strings'

type ManageClubsScreenProps = {
  onBack: () => void
}

export function ManageClubsScreen({ onBack }: ManageClubsScreenProps) {
  const clubs = useLiveQuery(() => listClubs(db), [])
  const [newClubName, setNewClubName] = useState('')
  const [warning, setWarning] = useState<string | null>(null)

  async function handleArchive(clubId: string) {
    const referencing = await findDrillsReferencingClub(db, clubId)
    if (referencing.length > 0) {
      setWarning(`${strings.clubsScreen.referencedWarning} (${referencing.length})`)
    }
    await archiveClub(db, clubId)
  }

  async function move(index: number, direction: -1 | 1) {
    if (!clubs) return
    const target = index + direction
    if (target < 0 || target >= clubs.length) return
    const reordered = [...clubs]
    const tmp = reordered[index]!
    reordered[index] = reordered[target]!
    reordered[target] = tmp
    await reorderClubs(
      db,
      reordered.map((c) => c.id),
    )
  }

  return (
    <div>
      <button type="button" className="button button--small" onClick={onBack}>
        {strings.drills.backToList}
      </button>
      <h1 className="section-title">{strings.clubsScreen.title}</h1>

      {warning && <p className="empty-state">{warning}</p>}

      <div className="field">
        <input
          className="field__input"
          placeholder={strings.clubsScreen.addClub}
          value={newClubName}
          onChange={(e) => setNewClubName(e.target.value)}
        />
        <button
          type="button"
          className="button button--primary"
          onClick={async () => {
            if (!newClubName.trim()) return
            await createCustomClub(db, { name: newClubName.trim() })
            setNewClubName('')
          }}
        >
          {strings.clubsScreen.addClub}
        </button>
      </div>

      <div className="row-list">
        {clubs?.map((club, index) => (
          <div key={club.id} className="row-list__item" style={{ cursor: 'default' }}>
            <span className="row-list__title">
              {club.name}
              {club.isArchived && <span className="badge">{strings.drills.archived}</span>}
            </span>
            <div className="button-row">
              <button
                type="button"
                className="button button--small"
                onClick={() => move(index, -1)}
              >
                ↑
              </button>
              <button type="button" className="button button--small" onClick={() => move(index, 1)}>
                ↓
              </button>
              <button
                type="button"
                className="button button--small"
                onClick={() => setClubInBag(db, club.id, !club.inBag)}
              >
                {strings.clubsScreen.inBag}: {club.inBag ? strings.common.yes : strings.common.no}
              </button>
              <button
                type="button"
                className="button button--small"
                onClick={() =>
                  club.isArchived ? unarchiveClub(db, club.id) : handleArchive(club.id)
                }
              >
                {club.isArchived ? strings.clubsScreen.unarchive : strings.clubsScreen.archive}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
