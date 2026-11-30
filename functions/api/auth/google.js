import {cookie, cookieValue, json, readJson, requireDatabase, sameOrigin} from '../../_utils/http.js';
import {inviteCookie, readInvite} from '../../_utils/vault-invites.js';
import {verifyGoogleCredential} from '../../_utils/google.js';
import {createSession, normalizeProfilePhoto, sessionCookie} from '../../_utils/sessions.js';

export async function onRequestPost({request, env}) {
  if (!sameOrigin(request)) return json({error: 'Invalid request origin.'}, 403);
  const unavailable = requireDatabase(env);
  if (unavailable) return unavailable;
  if (!env.GOOGLE_CLIENT_ID) return json({error: 'Google sign-in is not configured.'}, 503);
  const body = await readJson(request);
  const expectedNonce = cookieValue(request, 'dcr_oauth_nonce');
  if (!body?.credential || !expectedNonce) return json({error: 'Google sign-in expired. Try again.'}, 400);
  let claims;
  try {
    claims = await verifyGoogleCredential(body.credential, env.GOOGLE_CLIENT_ID, expectedNonce);
  } catch {
    return json({error: 'Google sign-in could not be verified. Try again.'}, 401);
  }
  try { return await establishSession(claims, request, env); }
  catch { return json({error: 'Your account could not be created right now.'}, 503); }
}

export async function establishSession(claims, request, env) {
  const now = Math.floor(Date.now() / 1000);
  const id = crypto.randomUUID();
  const insert = env.DB.prepare(`INSERT INTO users (id, google_sub, email, display_name, avatar_url, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(google_sub) DO UPDATE SET email = excluded.email,
    updated_at = excluded.updated_at
    RETURNING id, email, display_name AS displayName, avatar_url AS avatarUrl, avatar_full_url AS avatarFullUrl, favorite_series AS favoriteSeries, bio AS bio, collecting_since AS collectingSince, collection_goal AS collectionGoal`)
    .bind(id, claims.sub, claims.email, (claims.name || claims.email || '').slice(0, 20), claims.picture || '', now, now);
  const invite = readInvite(request, now);
  const user = invite ? await createInvitedAccount(env.DB, insert, id, invite, now) : await insert.first();
  const token = await createSession(env.DB, user.id);
  normalizeProfilePhoto(user);
  user.displayName = (user.displayName || user.email || '').slice(0, 20);
  const response = json({user});
  response.headers.append('Set-Cookie', sessionCookie(token, request));
  response.headers.append('Set-Cookie', cookie('dcr_oauth_nonce', '', request, 0));
  response.headers.append('Set-Cookie', cookie(inviteCookie, '', request, 0));
  return response;
}

async function createInvitedAccount(db, insert, id, invite, now) {
  const referral = db.prepare(`INSERT INTO vault_referrals(invitee_id, inviter_id, created_at)
    SELECT u.id, l.user_id, ? FROM users u JOIN vault_invite_links l ON l.token = ?
    WHERE u.id = ? AND u.id <> l.user_id`).bind(now, invite, id);
  const [result] = await db.batch([insert, referral]);
  return result.results[0];
}
