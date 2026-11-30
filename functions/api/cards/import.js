import {cardValues, normalizeCard} from '../../_utils/cards.js';
import {error, json, readJson, sameOrigin} from '../../_utils/http.js';
import {currentUser} from '../../_utils/sessions.js';

import {capacityError} from '../../_utils/vault-capacity.js';

export async function onRequestPost({request, env}) {
  if (!sameOrigin(request)) return json({error: 'Invalid request origin.'}, 403);
  const session = await currentUser(request, env);
  if (session.response) return session.response;
  const body = await readJson(request);
  if (!Array.isArray(body?.cards) || body.cards.length > 1000) return error('Import must contain up to 1,000 cards.');
  const result = await importCards(env.DB, session.user.id, body.cards);
  return json(result);
}

async function importCards(db, userId, entries) {
  let imported = 0;
  let skipped = 0;
  let capacitySkipped = 0;
  for (const entry of entries) {
    const card = normalizeCard(entry);
    if (!card) { skipped += 1; continue; }
    let result;
    try { result = await insertLegacyCard(db, userId, card); }
    catch (cause) {
      if (!capacityError(cause)) throw cause;
      capacitySkipped++;
      skipped++;
      continue;
    }
    if (result.meta?.changes) imported += 1;
    else skipped += 1;
  }
  return {imported, skipped, capacitySkipped};
}

async function insertLegacyCard(db, userId, card) {
  const now = Math.floor(Date.now() / 1000);
  const id = crypto.randomUUID();
  const insert = db.prepare(`INSERT OR IGNORE INTO cards (id, user_id, game, name, set_name, year, year_series, catalog_card_id,
    source_language, source_set_id, source_card_id, source_finish, card_number, rarity, grade_label, cert_number, status, buy_price, sell_price, buy_date, sold_date,
    bought_from, sold_to, notes, identification_status, field_provenance, artist, buy_currency, purchase_source, seller, received_date, card_type_label, language_label, series, category, pokemon_types, trainer_type, energy_kind, energy_type, color_elements, subtype_detail, set_source, inferred_fields, set_name_en, set_name_local, set_code, set_name_en_type, release_year, copyright_year, year_source, set_name_en_source, set_name_local_source, created_at, updated_at)
    VALUES (${Array(54).fill('?').join(', ')})`)
    .bind(id, userId, ...cardValues(card), now, now);
  const mark = db.prepare("UPDATE card_history SET kind = 'imported' WHERE card_id = ? AND user_id = ? AND kind = 'created'").bind(id, userId);
  const results = await db.batch([insert, mark]);
  return results[0];
}
