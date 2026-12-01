import {collectionSummary} from '../utils/collection-summary.js';
import {escapeHTML} from '../utils/format.js';

export function vaultSummary(cards) {
  const {sets, games} = collectionSummary(cards);
  const names = games.map(escapeHTML).join(' · ');
  return `<div class="vault-summary" aria-label="Collection summary"><div><strong>${sets}</strong> ${sets === 1 ? 'set' : 'sets'} <span aria-hidden="true">·</span> <strong>${games.length}</strong> ${games.length === 1 ? 'game' : 'games'}</div>${names ? `<p>${names}</p>` : ''}</div>`;
}
