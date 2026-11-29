import {json} from '../../_utils/http.js';
import {authorizeIntake, DRAFT_TTL_SECONDS} from '../../_utils/intake-drafts.js';

export async function onRequestGet({request, env}) {
  const session = await authorizeIntake(request, env);
  if (session.response) return session.response;
  const now = Math.floor(Date.now() / 1000);
  const rows = await env.DB.prepare(`SELECT id, status, version, created_at AS createdAt, updated_at AS updatedAt,
    expires_at AS expiresAt FROM intake_batches WHERE user_id = ? AND status = 'active' AND expires_at > ? ORDER BY updated_at DESC`)
    .bind(session.user.id, now).all();
  return json({batches: rows.results || []});
}

export async function onRequestPost({request, env}) {
  const session = await authorizeIntake(request, env, true);
  if (session.response) return session.response;
  const now = Math.floor(Date.now() / 1000), id = crypto.randomUUID();
  await env.DB.prepare(`INSERT INTO intake_batches (id, user_id, created_at, updated_at, expires_at)
    VALUES (?, ?, ?, ?, ?)`).bind(id, session.user.id, now, now, now + DRAFT_TTL_SECONDS).run();
  return json({batch: {id, status: 'active', version: 0, createdAt: now, updatedAt: now, expiresAt: now + DRAFT_TTL_SECONDS}}, 201);
}
