import {normalizeGameName} from './card-games.js';
import {displaySetName} from './set-name.js';

const key = value => value.normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase();

export function collectionSummary(cards) {
  const games = new Map();
  const sets = new Set();
  for (const card of cards) {
    const game = normalizeGameName(card.game);
    const gameKey = key(game);
    if (gameKey && !games.has(gameKey)) games.set(gameKey, game);
    const set = displaySetName(card.setName);
    if (set) sets.add(JSON.stringify([gameKey, key(set)]));
  }
  return {sets: sets.size, games: [...games.values()].sort((a, b) => a.localeCompare(b))};
}
