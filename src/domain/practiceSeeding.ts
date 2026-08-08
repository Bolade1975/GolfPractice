/** Returns the subset of `catalogue` whose defaultKey is not already present
 * in `existingKeys`. `existingKeys` must be built from ALL rows with a
 * defaultKey regardless of isArchived, so an archived default is never
 * re-inserted. There is no tombstone table — v1 forbids permanently
 * deleting any drill/club with isCustom:false, so the archived row itself
 * is the permanent record that the key is taken. */
export function planSeeding<T extends { defaultKey?: string }>(
  existingKeys: ReadonlySet<string>,
  catalogue: readonly T[],
): T[] {
  return catalogue.filter(
    (item) => item.defaultKey !== undefined && !existingKeys.has(item.defaultKey),
  )
}
