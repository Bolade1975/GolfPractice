import Dexie, { type Table } from 'dexie'
import type { Club, DrillDefinition, PracticeSession, Preferences } from '../domain/types'

// Schema changes must add a new .version(n).stores({...}) call (with an
// .upgrade() function if existing record shapes change) rather than editing
// a previous version in place.
export class GolfPracticeDB extends Dexie {
  clubs!: Table<Club, string>
  drills!: Table<DrillDefinition, string>
  practiceSessions!: Table<PracticeSession, string>
  preferences!: Table<Preferences, string>

  // A name parameter is accepted so tests can create isolated,
  // independently named databases instead of sharing the app's real one.
  constructor(name = 'GolfPractice') {
    super(name)
    this.version(1).stores({
      clubs: 'id, order, defaultKey, isArchived',
      drills: 'id, category, defaultKey, isArchived, isCustom',
      practiceSessions: 'id, drillId, variantId, date, excludedFromStats',
      preferences: 'id',
    })
  }
}

export const db = new GolfPracticeDB()
