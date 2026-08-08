import { EXPORT_FORMAT_VERSION, type GolfPracticeExport } from './exportFormat'
import { DRILL_CATEGORIES } from './types'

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

  if (raw.formatVersion !== EXPORT_FORMAT_VERSION) {
    errors.push(
      `Unsupported formatVersion: ${String(raw.formatVersion)} (expected ${EXPORT_FORMAT_VERSION})`,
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

  if (errors.length > 0) {
    return { valid: false, errors }
  }

  const clubs = raw.clubs as unknown[]
  const drills = raw.drills as unknown[]
  const sessions = raw.practiceSessions as unknown[]

  clubs.forEach((c, i) => validateClub(c, i, errors))
  drills.forEach((d, i) => validateDrill(d, i, errors))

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

  return { valid: true, data: raw as unknown as GolfPracticeExport }
}
