import {error, json} from '../../../../_utils/http.js';
import {authorizeIntake, DRAFT_TTL_SECONDS, MAX_ITEMS_PER_BATCH} from '../../../../_utils/intake-drafts.js';

export async function onRequestPost({request, env, params}) {
  const session = await authorizeIntake(request, env, true);
  if (session.response) return session.response;
  const user = session.user.id, now = Math.floor(Date.now() / 1000), id = crypto.randomUUID();
  const row = await env.DB.prepare(`INSERT INTO intake_items (id, batch_id, user_id, position, created_at, updated_at)
    SELECT ?, b.id, b.user_id, COALESCE((SELECT MAX(position) + 1 FROM intake_items WHERE batch_id = b.id), 0), ?, ?
    FROM intake_batches b WHERE b.id = ? AND b.user_id = ? AND b.status = 'active' AND b.expires_at > ?
    AND (SELECT count(*) FROM intake_items WHERE batch_id = b.id AND deleted_at IS NULL) < ? RETURNING position`)
    .bind(id, now, now, params.id, user, now, MAX_ITEMS_PER_BATCH).first();
  if (!row) {
    const batch = await env.DB.prepare("SELECT id FROM intake_batches WHERE id = ? AND user_id = ? AND status = 'active' AND expires_at > ?").bind(params.id, user, now).first();
    return batch ? error('This batch has reached its card limit.', 409) : error('Batch not found.', 404);
  }
  await env.DB.prepare('UPDATE intake_batches SET updated_at = ?, expires_at = ? WHERE id = ? AND user_id = ?')
    .bind(now, now + DRAFT_TTL_SECONDS, params.id, user).run();
  return json({item: {id, batchId: params.id, position: row.position, version: 0, imageVersion: 0,
    draft: {}, reading: {}, readingStatus: 'idle', saveStatus: 'draft', savedCardId: null, errorCode: '', updatedAt: now}}, 201);
}
