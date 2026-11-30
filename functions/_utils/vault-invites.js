import {cookieValue} from './http.js';

export const inviteCookie = 'dcr_invite';
export const inviteLifetime = 30 * 86400;
export const validInvite = token => /^[A-Za-z0-9_-]{10}$/.test(token);

export function inviteToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  return Array.from(bytes, value => alphabet[value & 63]).join('');
}

export function readInvite(request, now = Math.floor(Date.now() / 1000)) {
  const [token, expires] = cookieValue(request, inviteCookie).split('.');
  return validInvite(token) && Number(expires) > now && Number(expires) <= now + inviteLifetime ? token : '';
}

export async function inviterName(db, token) {
  if (!token) return null;
  const inviter = await db.prepare(`SELECT u.display_name AS name FROM vault_invite_links l
    JOIN users u ON u.id = l.user_id WHERE l.token = ?`).bind(token).first();
  return inviter ? inviter.name || 'a DCR Vault member' : null;
}
