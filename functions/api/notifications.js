import {currentUser} from '../_utils/sessions.js';
import {json, sameOrigin} from '../_utils/http.js';

export async function onRequestGet({request, env}) {
  const session = await currentUser(request, env);
  if (session.response) return session.response;
  const rows = await env.DB.prepare('SELECT id, message, created_at, read_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC, id DESC').bind(session.user.id).all();
  return json({notifications: rows.results});
}

export async function onRequestPost({request, env}) {
  if (!sameOrigin(request)) return json({error: 'Invalid request origin.'}, 403);
  const session = await currentUser(request, env);
  if (session.response) return session.response;
  let body;
  try { body = await request.json(); } catch { return json({error: 'Invalid request.'}, 400); }
  if (body.action === 'read-all') {
    await env.DB.prepare('UPDATE notifications SET read_at = unixepoch() WHERE user_id = ? AND read_at IS NULL').bind(session.user.id).run();
  } else if (body.action === 'delete-all') {
    await env.DB.prepare('DELETE FROM notifications WHERE user_id = ?').bind(session.user.id).run();
  } else return json({error: 'Invalid action.'}, 400);
  return json({ok: true});
}
