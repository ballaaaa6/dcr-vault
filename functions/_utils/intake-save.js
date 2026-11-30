import {capacityError} from './vault-capacity.js';
import {INSERT_CARD} from '../api/cards.js';
import {cardValues, normalizeCard} from './cards.js';
import {parseObject} from './intake-drafts.js';

export function draftCard(item) {
  const draft = parseObject(item.draft_json), versions = parseObject(item.field_versions_json), reading = parseObject(item.reading_json);
  const required = ['game','language','year','setName','cardNumber','name','rarity','gradeLabel','certNumber'];
  if (!required.every(key => typeof draft[key] === 'string' && draft[key].trim())) return null;
  const fieldProvenance = {};
  for (const key of ['name','setName','year','cardNumber','rarity']) {
    fieldProvenance[key] = versions[key] ? 'user' : reading.applied?.includes(key) ? 'gemini' : 'unknown';
  }
  fieldProvenance.sourceLanguage = versions.language ? 'user' : reading.applied?.includes('language') ? 'gemini' : 'unknown';
  return normalizeCard({...draft, sourceLanguage: draft.language, cardTypeLabel: draft.game,
    identificationStatus: reading.fields ? 'unresolved' : 'unknown', fieldProvenance,
    inferredFields: (reading.fields?.inferredFields || []).filter(field => !versions[field === 'set' ? 'setName' : field]), releaseYear: draft.year,
    yearSource: versions.year ? 'user' : reading.fields?.yearSource || '', status:'in-vault'});
}

export async function createIntakeCard(db, item, user, now) {
  const card = draftCard(item);
  if (!card) return {error:'missing_fields'};
  // Use the draft UUID as the final card UUID; the insert and state transition are atomic.
  const insertSql = INSERT_CARD.replace(/VALUES \(([^)]+)\)$/, `SELECT $1 WHERE EXISTS
    (SELECT 1 FROM intake_items i JOIN intake_batches b ON b.id = i.batch_id AND b.user_id = i.user_id
     WHERE i.id = ? AND i.user_id = ? AND i.version = ? AND i.save_status = 'draft' AND i.deleted_at IS NULL
     AND b.status = 'active' AND b.expires_at > ?
     AND EXISTS (SELECT 1 FROM intake_images img WHERE img.item_id = i.id AND img.user_id = i.user_id AND img.side = 'front'))`);
  const insert = db.prepare(insertSql).bind(item.id, user, ...cardValues(card), now, now, item.id, user, item.version, now);
  const transition = db.prepare(`UPDATE intake_items SET saved_card_id = id, save_status = 'images_pending',
    version = version + 1, updated_at = ? WHERE id = ? AND user_id = ? AND version = ? AND save_status = 'draft'
    AND EXISTS (SELECT 1 FROM cards WHERE id = intake_items.id AND user_id = ?)`)
    .bind(now, item.id, user, item.version, user);
  try {
    const result = await db.batch([insert, transition]);
    return result[0].meta?.changes && result[1].meta?.changes ? {cardId:item.id} : {error:'draft_changed'};
  } catch (cause) {
    if (capacityError(cause)) return {error:'vault_capacity_reached'};
    if (/unique/i.test(String(cause?.message))) return {error:'cert_conflict'};
    throw cause;
  }
}
