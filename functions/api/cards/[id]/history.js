import {error, json} from '../../../_utils/http.js';
import {currentUser} from '../../../_utils/sessions.js';

export async function onRequestGet({request, env, params}) {
  const session = await currentUser(request, env);
  if (session.response) return session.response;
  const userId = session.user.id;
  const card = await env.DB.prepare('SELECT created_at FROM cards WHERE id = ? AND user_id = ?').bind(params.id, userId).first();
  if (!card) return error('Card not found in your vault.', 404);
  const url = new URL(request.url);
  const cursor = url.searchParams.get('before');
  if (cursor === 'created') {
    const recorded = await env.DB.prepare("SELECT id FROM card_history WHERE card_id = ? AND user_id = ? AND kind IN ('created', 'imported')").bind(params.id, userId).first();
    if (recorded) return error('Invalid history cursor.');
    return json({events: [{id: 0, occurredAt: card.created_at, kind: 'created', changes: []}], nextCursor: null});
  }
  if (cursor && (!/^[1-9]\d*$/.test(cursor) || !Number.isSafeInteger(Number(cursor)))) return error('Invalid history cursor.');
  const rows = await env.DB.prepare(`SELECT id, occurred_at, kind, changes FROM card_history
    WHERE card_id = ? AND user_id = ? AND id < ? ORDER BY id DESC LIMIT 21`)
    .bind(params.id, userId, cursor ? Number(cursor) : Number.MAX_SAFE_INTEGER).all();
  const results = rows.results || [];
  const more = results.length > 20;
  const events = results.slice(0, 20).map(row => ({id: row.id, occurredAt: row.occurred_at, kind: row.kind, changes: JSON.parse(row.changes)}));
  let nextCursor = more ? String(events.at(-1).id) : null;
  if (!more && !events.some(event => (event.kind === 'created' || event.kind === 'imported'))) {
    const created = await env.DB.prepare("SELECT id FROM card_history WHERE card_id = ? AND user_id = ? AND kind IN ('created', 'imported')").bind(params.id, userId).first();
    if (!created && events.length === 20) nextCursor = 'created';
    else if (!created) events.push({id: 0, occurredAt: card.created_at, kind: 'created', changes: []});
  }
  return json({events, nextCursor});
}
