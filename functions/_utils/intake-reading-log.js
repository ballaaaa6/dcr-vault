import {safeLogPayload} from './identification-log.js';

const keys = ['game', 'language', 'year', 'setName', 'cardNumber', 'name', 'rarity', 'category', 'colorElements', 'subtypeDetail'];
export function readingFields(value) {
  return Object.fromEntries(keys.filter(key => Object.hasOwn(value || {}, key)).map(key => [key, value[key]]));
}

export async function recordIntakeEdit(db, userId, itemId, logId, patch, now) {
  const fields = readingFields(patch);
  if (!logId || !Object.keys(fields).length) return;
  try {
    await db.prepare(`INSERT INTO intake_reading_events (id, request_id, user_id, item_id, created_at, expires_at, event_json)
      SELECT ?, request_id, user_id, ?, ?, expires_at, ? FROM identification_logs
      WHERE request_id = ? AND user_id = ? AND expires_at > ?`)
      .bind(crypto.randomUUID(), itemId, now, safeLogPayload({type:'edit', fields}), logId, userId, now).run();
  } catch (cause) { console.warn('Intake reading event unavailable.', {code:cause?.name || 'Error'}); }
}
