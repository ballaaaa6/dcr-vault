/** Select a stable paper design for a card without storing extra state. */
export function vaultPaperVariant(id) {
  let hash = 2166136261;
  for (const character of String(id ?? '')) {
    hash = Math.imul(hash ^ character.codePointAt(0), 16777619);
  }
  return (hash >>> 0) % 5 + 1;
}
