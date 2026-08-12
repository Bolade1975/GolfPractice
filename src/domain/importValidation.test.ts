import { describe, expect, it } from 'vitest'
import { validateExportFile } from './importValidation'
import { EXPORT_FORMAT_VERSION } from './exportFormat'

function validFile() {
  return {
    formatVersion: EXPORT_FORMAT_VERSION,
    exportedAt: '2026-01-01T00:00:00.000Z',
    clubs: [{ id: 'c1', name: 'Putter', order: 0 }],
    drills: [
      {
        id: 'd1',
        name: 'Test Drill',
        category: 'putting',
        primaryMetric: { id: 'primary', unit: 'points', direction: 'higherIsBetter' },
        secondaryMetrics: [] as unknown[],
      },
    ],
    practiceSessions: [{ id: 's1', drillId: 'd1', primaryResult: 5, snapshot: {} }],
    preferences: { id: 'singleton', defaultDistanceUnit: 'metres', defaultProximityUnit: 'metres' },
    notes: [
      {
        id: 'n1',
        date: '2026-01-01',
        category: 'putting',
        source: 'ownNote',
        text: 'Some note text',
      },
    ],
  }
}

/** A genuine v1-shaped file: no `notes` key at all. */
function validV1File() {
  const file = validFile() as Record<string, unknown>
  delete file.notes
  return { ...file, formatVersion: 1 }
}

describe('validateExportFile', () => {
  it('accepts a well-formed file', () => {
    const result = validateExportFile(validFile())
    expect(result.valid).toBe(true)
  })

  it('rejects a non-object', () => {
    const result = validateExportFile('not an object')
    expect(result.valid).toBe(false)
  })

  it('rejects an unsupported formatVersion before any other checks', () => {
    const result = validateExportFile({ ...validFile(), formatVersion: 999 })
    expect(result.valid).toBe(false)
    if (!result.valid) {
      expect(result.errors[0]).toMatch(/formatVersion/)
    }
  })

  it('rejects a drill with an invalid category', () => {
    const file = validFile()
    file.drills[0]!.category = 'not-a-category'
    const result = validateExportFile(file)
    expect(result.valid).toBe(false)
  })

  it('rejects a drill with more than 3 secondary metrics', () => {
    const file = validFile()
    file.drills[0]!.secondaryMetrics = [
      { id: 's1', unit: 'points', direction: 'higherIsBetter' },
      { id: 's2', unit: 'points', direction: 'higherIsBetter' },
      { id: 's3', unit: 'points', direction: 'higherIsBetter' },
      { id: 's4', unit: 'points', direction: 'higherIsBetter' },
    ]
    const result = validateExportFile(file)
    expect(result.valid).toBe(false)
  })

  it('rejects a session referencing a drillId not present in the file', () => {
    const file = validFile()
    file.practiceSessions[0]!.drillId = 'unknown-drill'
    const result = validateExportFile(file)
    expect(result.valid).toBe(false)
  })

  it('rejects missing required top-level arrays', () => {
    const file = validFile() as Record<string, unknown>
    delete file.clubs
    const result = validateExportFile(file)
    expect(result.valid).toBe(false)
  })

  it('rejects a note with an invalid category', () => {
    const file = validFile()
    file.notes[0]!.category = 'not-a-category'
    const result = validateExportFile(file)
    expect(result.valid).toBe(false)
  })

  it('rejects a note with an invalid source', () => {
    const file = validFile()
    file.notes[0]!.source = 'not-a-source'
    const result = validateExportFile(file)
    expect(result.valid).toBe(false)
  })

  it('accepts a genuine v1-shaped file (no notes key) and treats it as zero notes', () => {
    const result = validateExportFile(validV1File())
    expect(result.valid).toBe(true)
    if (!result.valid) return
    expect(result.data.notes).toEqual([])
  })
})
