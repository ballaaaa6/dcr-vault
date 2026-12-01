import {json} from '../../_utils/http.js';
import {authorizeIntake} from '../../_utils/intake-drafts.js';

export async function onRequestGet({request, env}) {
  const session = await authorizeIntake(request, env);
  if (session.response) return session.response;
  const itemId = new URL(request.url).searchParams.get('itemId') || '';
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(itemId)) return json({error:'Invalid item ID.'}, 400);
  const rows = await env.DB.prepare(`SELECT request_id, created_at, expires_at, model, outcome, reading_json, browser_json
    FROM identification_logs WHERE user_id = ? AND expires_at > ? AND json_extract(reading_json, '$.type') = 'batch'
    AND json_extract(reading_json, '$.itemId') = ? ORDER BY created_at DESC LIMIT 50`)
    .bind(session.user.id, Math.floor(Date.now() / 1000), itemId).all();
  return json({logs:rows.results || []});
}
