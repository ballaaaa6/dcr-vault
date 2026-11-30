import {currentUser} from '../_utils/sessions.js';
import {error, json, sameOrigin} from '../_utils/http.js';
import {inviteToken} from '../_utils/vault-invites.js';

export async function onRequestPost({request, env}) {
  if (!sameOrigin(request)) return error('Invalid request origin.', 403);
  const session = await currentUser(request, env);
  if (session.response) return session.response;
  const id = session.user.id;
  await env.DB.prepare('INSERT OR IGNORE INTO vault_invite_links(user_id, token) VALUES (?, ?)').bind(id, inviteToken()).run();
  const link = await env.DB.prepare('SELECT token FROM vault_invite_links WHERE user_id = ?').bind(id).first();
  if (!link) return error('Could not create a link. Try again.', 503);
  const {results} = await env.DB.prepare(`SELECT r.created_at AS createdAt, u.display_name AS name
    FROM vault_referrals r JOIN users u ON u.id = r.invitee_id
    WHERE r.inviter_id = ? ORDER BY r.created_at DESC`).bind(id).all();
  return json({path: `/invite/${link.token}`, history: results.map(row => ({createdAt: row.createdAt, name: row.name ? `${Array.from(row.name)[0]}•••` : 'Member'}))});
}
