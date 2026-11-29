import {error} from './http.js';
import {authorizeIntake} from './intake-drafts.js';

const sides = new Set(['front', 'back', 'back-top-left', 'back-top-right', 'back-bottom-left', 'back-bottom-right']);

export async function imageScope(request, env, params, mutation) {
  const session = await authorizeIntake(request, env, mutation);
  if (session.response) return session;
  if (!sides.has(params.side)) return {response: error('Image not found.', 404)};
  if (!env.INTAKE_IMAGES && !env.ORCL_MEDIA_ORIGIN) return {response: error('Draft image storage is not configured.', 503)};
  const now = Math.floor(Date.now() / 1000), user = session.user.id;
  const item = await env.DB.prepare(`SELECT i.id, i.batch_id, i.version, i.image_version, i.save_status
    FROM intake_items i JOIN intake_batches b ON b.id = i.batch_id AND b.user_id = i.user_id
    WHERE i.id = ? AND i.user_id = ? AND i.deleted_at IS NULL AND b.status = 'active' AND b.expires_at > ?`)
    .bind(params.id, user, now).first();
  return item ? {item, user, side: params.side, now} : {response: error('Card draft not found.', 404)};
}

export function imageSignatureMatches(bytes, type) {
  if (type === 'image/jpeg') return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (type === 'image/png') return bytes.length >= 8 && [137,80,78,71,13,10,26,10].every((value, i) => bytes[i] === value);
  if (type === 'image/webp') return bytes.length >= 12 && String.fromCharCode(...bytes.subarray(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.subarray(8, 12)) === 'WEBP';
  return false;
}

export async function digestImage(bytes) {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(value => value.toString(16).padStart(2, '0')).join('');
}
