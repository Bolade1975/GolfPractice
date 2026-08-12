import type { GolfPracticeExport } from './exportFormat'
import { DRILL_CATEGORIES, NOTE_CATEGORIES, NOTE_SOURCES } from './types'

// Backups written before notes existed carry formatVersion 1 and have no
// `notes` key at all. Both 1 and 2 are accepted so old backups remain
// importable; a v1 file is treated as having zero notes (see below).
const SUPPORTED_FORMAT_VERSIONS = [1, 2] as const

export type ValidationResult =
  { valid: true; data: GolfPracticeExport } | { valid: false; errors: string[] }

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function isString(v: unknown): v is string {
  return typeof v === 'string'
}

function validateClub(c: unknown, index: number, errors: string[]): void {
  if (!isRecord(c)) {
    errors.push(`clubs[${index}]: not an object`)
    return
  }
  if (!isString(c.id)) errors.push(`clubs[${index}]: missing/invalid id`)
  if (!isString(c.name)) errors.push(`clubs[${index}]: missing/invalid name`)
  if (typeof c.order !== 'number') errors.push(`clubs[${index}]: missing/invalid order`)
}

function validateMetric(m: unknown, path: string, errors: string[]): void {
  if (!isRecord(m)) {
    errors.push(`${path}: not an object`)
    return
  }
  if (!isString(m.id)) errors.push(`${path}: missing id`)
  if (!isString(m.unit)) errors.push(`${path}: missing unit`)
  if (m.direction !== 'higherIsBetter' && m.direction !== 'lowerIsBetter') {
    errors.push(`${path}: invalid direction`)
  }
}

function validateDrill(d: unknown, index: number, errors: string[]): void {
  if (!isRecord(d)) {
    errors.push(`drills[${index}]: not an object`)
    return
  }
  if (!isString(d.id)) errors.push(`drills[${index}]: missing id`)
  if (!isString(d.name)) errors.push(`drills[${index}]: missing name`)
  if (!DRILL_CATEGORIES.includes(d.category as (typeof DRILL_CATEGORIES)[number])) {
    errors.push(`drills[${index}]: invalid category`)
  }
  validateMetric(d.primaryMetric, `drills[${index}].primaryMetric`, errors)
  if (!Array.isArray(d.secondaryMetrics)) {
    errors.push(`drills[${index}].secondaryMetrics: not an array`)
  } else if (d.secondaryMetrics.length > 3) {
    errors.push(`drills[${index}].secondaryMetrics: more than 3 secondary metrics`)
  }
}

function validateNote(n: unknown, index: number, errors: string[]): void {
  if (!isRecord(n)) {
    errors.push(`notes[${index}]: not an object`)
    return
  }
  if (!isString(n.id)) errors.push(`notes[${index}]: missing/invalid id`)
  if (!isString(n.date)) errors.push(`notes[${index}]: missing/invalid date`)
  if (!NOTE_CATEGORIES.includes(n.category as (typeof NOTE_CATEGORIES)[number])) {
    errors.push(`notes[${index}]: invalid category`)
  }
  if (!NOTE_SOURCES.includes(n.source as (typeof NOTE_SOURCES)[number])) {
    errors.push(`notes[${index}]: invalid source`)
  }
  if (!isString(n.text)) errors.push(`notes[${index}]: missing/invalid text`)
}

function validateSession(
  s: unknown,
  index: number,
  drillIds: ReadonlySet<string>,
  errors: string[],
): void {
  if (!isRecord(s)) {
    errors.push(`practiceSessions[${index}]: not an object`)
    return
  }
  if (!isString(s.id)) errors.push(`practiceSessions[${index}]: missing id`)
  if (!isString(s.drillId)) {
    errors.push(`practiceSessions[${index}]: missing drillId`)
  } else if (!drillIds.has(s.drillId)) {
    errors.push(
      `practiceSessions[${index}]: drillId "${s.drillId}" not present in this file's drills`,
    )
  }
  if (typeof s.primaryResult !== 'number') {
    errors.push(`practiceSessions[${index}]: missing/invalid primaryResult`)
  }
  if (!isRecord(s.snapshot)) {
    errors.push(`practiceSessions[${index}]: missing snapshot`)
  }
}

/** Full structural validation, runs before any database access. */
export function validateExportFile(raw: unknown): ValidationResult {
  const errors: string[] = []

  if (!isRecord(raw)) {
    return { valid: false, errors: ['File is not a valid JSON object.'] }
  }

  const formatVersion = raw.formatVersion
  const isSupportedVersion = SUPPORTED_FORMAT_VERSIONS.includes(
    formatVersion as (typeof SUPPORTED_FORMAT_VERSIONS)[number],
  )
  if (!isSupportedVersion) {
    errors.push(
      `Unsupported formatVersion: ${String(formatVersion)} (expected one of ${SUPPORTED_FORMAT_VERSIONS.join(', ')})`,
    )
    // Version mismatch makes the rest of the structural checks unreliable —
    // stop here rather than cascading confusing errors.
    return { valid: false, errors }
  }

  if (!isString(raw.exportedAt)) errors.push('Missing/invalid exportedAt')
  if (!Array.isArray(raw.clubs)) errors.push('Missing/invalid clubs array')
  if (!Array.isArray(raw.drills)) errors.push('Missing/invalid drills array')
  if (!Array.isArray(raw.practiceSessions)) errors.push('Missing/invalid practiceSessions array')
  if (!isRecord(raw.preferences)) errors.push('Missing/invalid preferences object')
  // A v1 file has no `notes` key at all — that's expected, not an error.
  // Only validate the shape when a notes array is actually present.
  if (raw.notes !== undefined && !Array.isArray(raw.notes)) {
    errors.push('Invalid notes array')
  }

  if (errors.length > 0) {
    return { valid: false, errors }
  }

  const clubs = raw.clubs as unknown[]
  const drills = raw.drills as unknown[]
  const sessions = raw.practiceSessions as unknown[]
  const notes = (raw.notes as unknown[] | undefined) ?? []

  clubs.forEach((c, i) => validateClub(c, i, errors))
  drills.forEach((d, i) => validateDrill(d, i, errors))
  notes.forEach((n, i) => validateNote(n, i, errors))

  const drillIds = new Set(
    drills
      .filter(isRecord)
      .map((d) => d.id)
      .filter(isString),
  )
  sessions.forEach((s, i) => validateSession(s, i, drillIds, errors))

  if (errors.length > 0) {
    return { valid: false, errors }
  }

  // A v1 file (no `notes` key) is treated as zero notes to import — every
  // downstream consumer always sees an array, never undefined.
  const data: GolfPracticeExport = {
    ...(raw as unknown as GolfPracticeExport),
    notes: notes as GolfPracticeExport['notes'],
  }

  return { valid: true, data }
}
