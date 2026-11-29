import {currentUser} from '../_utils/sessions.js';
import {json, sameOrigin} from '../_utils/http.js';

export async function onRequestGet({request, env}) {
  const session = await currentUser(request, env);
  if (session.response) return session.response;
  const rows = await env.DB.prepare(`SELECT n.id, n.message, n.created_at, n.read_at, r.card_id, r.card_name, r.cert_number, r.details,
    CASE WHEN c.id IS NOT NULL THEN 1 ELSE 0 END AS card_exists
    FROM notifications n LEFT JOIN certificate_reports r ON r.notification_id = n.id AND r.owner_id = n.user_id
    LEFT JOIN cards c ON c.id = r.card_id AND c.user_id = n.user_id
    WHERE n.user_id = ? ORDER BY n.created_at DESC, n.id DESC`).bind(session.user.id).all();
  return json({notifications: rows.results});
}

export async function onRequestPost({request, env}) {
  if (!sameOrigin(request)) return json({error: 'Invalid request origin.'}, 403);
  const session = await currentUser(request, env);
  if (session.response) return session.response;
  let body;
  try { body = await request.json(); } catch { return json({error: 'Invalid request.'}, 400); }
  if (body.action === 'read-one' && typeof body.id === 'string') {
    await env.DB.prepare('UPDATE notifications SET read_at = COALESCE(read_at, unixepoch()) WHERE user_id = ? AND id = ?').bind(session.user.id, body.id).run();
  } else if (body.action === 'read-all') {
    await env.DB.prepare('UPDATE notifications SET read_at = unixepoch() WHERE user_id = ? AND read_at IS NULL').bind(session.user.id).run();
  } else if (body.action === 'delete-all') {
    await env.DB.prepare('DELETE FROM notifications WHERE user_id = ?').bind(session.user.id).run();
  } else return json({error: 'Invalid action.'}, 400);
  return json({ok: true});
}
