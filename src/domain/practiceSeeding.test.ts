import { describe, expect, it } from 'vitest'
import { planSeeding } from './practiceSeeding'

type Item = { defaultKey?: string; name: string }

describe('planSeeding', () => {
  const catalogue: Item[] = [
    { defaultKey: 'a', name: 'A' },
    { defaultKey: 'b', name: 'B' },
    { defaultKey: 'c', name: 'C' },
  ]

  it('seeding an empty set inserts all items', () => {
    const plan = planSeeding(new Set(), catalogue)
    expect(plan).toHaveLength(3)
  })

  it('re-running with all keys already present inserts nothing (idempotent)', () => {
    const plan = planSeeding(new Set(['a', 'b', 'c']), catalogue)
    expect(plan).toHaveLength(0)
  })

  it('only inserts truly-missing keys', () => {
    const plan = planSeeding(new Set(['a']), catalogue)
    expect(plan.map((i) => i.defaultKey)).toEqual(['b', 'c'])
  })

  it('archived defaults are excluded when their key is in existingKeys regardless of archived status', () => {
    // existingKeys is expected to be built from ALL rows (including
    // archived) by the caller — planSeeding itself is agnostic to archive
    // status, it only looks at the key set.
    const existingKeysIncludingArchived = new Set(['a'])
    const plan = planSeeding(existingKeysIncludingArchived, catalogue)
    expect(plan.find((i) => i.defaultKey === 'a')).toBeUndefined()
  })

  it('items without a defaultKey are never planned for seeding', () => {
    const withCustom: Item[] = [...catalogue, { name: 'custom, no key' }]
    const plan = planSeeding(new Set(), withCustom)
    expect(plan.every((i) => i.defaultKey !== undefined)).toBe(true)
    expect(plan).toHaveLength(3)
  })
})
