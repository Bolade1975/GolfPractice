import type { GolfPracticeDB } from './schema'
import { generateId } from '../domain/id'
import type { Club, DrillDefinition } from '../domain/types'

function nowIso(): string {
  return new Date().toISOString()
}

export async function listClubs(db: GolfPracticeDB, includeArchived = true): Promise<Club[]> {
  const all = await db.clubs.orderBy('order').toArray()
  return includeArchived ? all : all.filter((c) => !c.isArchived)
}

export async function listBagClubs(db: GolfPracticeDB): Promise<Club[]> {
  const all = await listClubs(db, false)
  return all.filter((c) => c.inBag)
}

export async function createCustomClub(
  db: GolfPracticeDB,
  input: { name: string; order?: number },
): Promise<Club> {
  const existing = await db.clubs.toArray()
  const order = input.order ?? existing.length
  const now = nowIso()
  const club: Club = {
    id: generateId(),
    name: input.name,
    order,
    inBag: true,
    isDefault: false,
    isArchived: false,
    createdAt: now,
    updatedAt: now,
  }
  await db.clubs.add(club)
  return club
}

export async function updateClub(
  db: GolfPracticeDB,
  id: string,
  changes: Partial<Pick<Club, 'name' | 'order' | 'inBag'>>,
): Promise<Club> {
  const club = await db.clubs.get(id)
  if (!club) throw new Error(`Club ${id} not found`)
  const updated: Club = { ...club, ...changes, updatedAt: nowIso() }
  await db.clubs.put(updated)
  return updated
}

export async function reorderClubs(db: GolfPracticeDB, orderedIds: string[]): Promise<void> {
  const now = nowIso()
  await db.transaction('rw', db.clubs, async () => {
    for (let i = 0; i < orderedIds.length; i++) {
      await db.clubs.update(orderedIds[i]!, { order: i, updatedAt: now })
    }
  })
}

export async function setClubInBag(db: GolfPracticeDB, id: string, inBag: boolean): Promise<Club> {
  return updateClub(db, id, { inBag })
}

export async function findDrillsReferencingClub(
  db: GolfPracticeDB,
  clubId: string,
): Promise<DrillDefinition[]> {
  const drills = await db.drills.toArray()
  return drills.filter((d) => !d.isArchived && d.clubIds.includes(clubId))
}

async function findSessionsReferencingClub(db: GolfPracticeDB, clubId: string): Promise<number> {
  const sessions = await db.practiceSessions.toArray()
  return sessions.filter((s) => s.clubs.some((c) => c.id === clubId)).length
}

/** Never deletes — flips isArchived:true and inBag:false. Same protection
 * for default (Addendum A4) and custom clubs alike when callers choose to
 * archive rather than delete. */
export async function archiveClub(db: GolfPracticeDB, id: string): Promise<Club> {
  const club = await db.clubs.get(id)
  if (!club) throw new Error(`Club ${id} not found`)
  const updated: Club = { ...club, isArchived: true, inBag: false, updatedAt: nowIso() }
  await db.clubs.put(updated)
  return updated
}

export async function unarchiveClub(db: GolfPracticeDB, id: string): Promise<Club> {
  const club = await db.clubs.get(id)
  if (!club) throw new Error(`Club ${id} not found`)
  const updated: Club = { ...club, isArchived: false, updatedAt: nowIso() }
  await db.clubs.put(updated)
  return updated
}

export class ClubInUseError extends Error {
  constructor(
    public referencingDrillCount: number,
    public referencingSessionCount: number,
  ) {
    super(
      `Cannot delete: used by ${referencingDrillCount} drill(s) and ${referencingSessionCount} session(s).`,
    )
    this.name = 'ClubInUseError'
  }
}

/** Only permitted when no drill or session references this club, and only
 * for custom clubs — default clubs can never be hard-deleted (Addendum A4). */
export async function deleteClub(db: GolfPracticeDB, id: string): Promise<void> {
  const club = await db.clubs.get(id)
  if (!club) return
  if (club.isDefault || club.defaultKey !== undefined) {
    throw new Error('Default clubs can only be archived, never permanently deleted.')
  }
  const referencingDrills = await findDrillsReferencingClub(db, id)
  const referencingSessionCount = await findSessionsReferencingClub(db, id)
  if (referencingDrills.length > 0 || referencingSessionCount > 0) {
    throw new ClubInUseError(referencingDrills.length, referencingSessionCount)
  }
  await db.clubs.delete(id)
}
