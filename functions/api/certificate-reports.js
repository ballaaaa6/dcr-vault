import {currentUser} from '../_utils/sessions.js';
import {json, sameOrigin, readJson} from '../_utils/http.js';
import {normalizeCertNumber} from '../_utils/cards.js';

export async function onRequestPost({request, env}) {
  if (!sameOrigin(request)) return json({error: 'Invalid request origin.'}, 403);
  const session = await currentUser(request, env);
  if (session.response) return session.response;
  const body = await readJson(request);
  const cert = normalizeCertNumber(body?.cert);
  const details = typeof body?.details === 'string' ? body.details.trim() : '';
  if (!cert || !details || details.length > 1000) return json({error: 'Enter details of up to 1,000 characters.'}, 400);
  const card = await env.DB.prepare('SELECT id, user_id, name, cert_number FROM cards WHERE cert_number = ?').bind(cert).first();
  if (!card) return json({error: 'Certificate not found.'}, 404);
  if (card.user_id === session.user.id) return json({error: 'You can edit your own card in Vault.'}, 400);
  const recent = await env.DB.prepare('SELECT COUNT(*) AS count FROM certificate_reports WHERE reporter_id = ? AND created_at > unixepoch() - 3600').bind(session.user.id).first();
  if (recent.count >= 10) return json({error: 'Too many reports. Please try again later.'}, 429);
  const duplicate = await env.DB.prepare('SELECT id FROM certificate_reports WHERE reporter_id = ? AND card_id = ? AND details = ? AND created_at > unixepoch() - 600').bind(session.user.id, card.id, details).first();
  if (duplicate) return json({ok: true});
  const id = crypto.randomUUID(), notificationId = crypto.randomUUID();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO notifications(id,user_id,message,created_at) VALUES(?,?,?,unixepoch())').bind(notificationId, card.user_id, 'Incorrect certificate information reported'),
    env.DB.prepare('INSERT INTO certificate_reports(id,notification_id,owner_id,reporter_id,card_id,cert_number,card_name,details,created_at) VALUES(?,?,?,?,?,?,?,?,unixepoch())').bind(id, notificationId, card.user_id, session.user.id, card.id, card.cert_number, card.name, details)
  ]);
  return json({ok: true});
}
