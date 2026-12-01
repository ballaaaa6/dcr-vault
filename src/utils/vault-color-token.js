const stripMarks = value => value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');

function colorTokenSlug(value) {
  return stripMarks(String(value || '').replaceAll('ß', 'ss').replaceAll('ł', 'l').replaceAll('Ł', 'L'))
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/** Return the CSS token name for one registered game/classification pair. */
export function vaultColorTokenName(game, classification) {
  const gameSlug = colorTokenSlug(game);
  const classSlug = colorTokenSlug(classification);
  if (!gameSlug || !classSlug) return null;
  return gameSlug === 'pokemon' ? `--vault-tint-${classSlug}` : `--vault-color-${gameSlug}-${classSlug}`;
}
