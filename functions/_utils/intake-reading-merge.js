import {normalizeGameName} from '../../src/utils/card-games.js';

const fields = ['game', 'language', 'year', 'setName', 'cardNumber', 'name', 'rarity', 'category', 'colorElements', 'subtypeDetail'];
const classification = new Set(['category', 'colorElements', 'subtypeDetail']);

// Field versions are snapshotted when the reading is queued, not when it finishes.
export function mergeIntakeReading(draft, versions, queuedVersions, reading) {
  const result = {...draft};
  const applied = [], preserved = [];
  const gameConflict = versions.game > 0 && draft.game && normalizeGameName(draft.game).toLowerCase() !== normalizeGameName(reading?.game).toLowerCase();
  for (const key of fields) {
    if (gameConflict && classification.has(key) || (versions[key] || 0) > 0 || (versions[key] || 0) !== (queuedVersions[key] || 0)) { preserved.push(key); continue; }
    const value = reading?.[key];
    if (typeof value === 'string' && value || Array.isArray(value) && value.length) {
      result[key] = Array.isArray(value) ? [...value] : value;
      applied.push(key);
    }
  }
  return {draft: result, applied, preserved};
}

export function readingIsCurrent(item, jobItem) {
  return !item.deleted_at && item.save_status === 'draft' && item.reading_status === 'reading' &&
    item.image_version === jobItem.image_version;
}
