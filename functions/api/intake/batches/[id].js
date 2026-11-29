import {error, json} from '../../../_utils/http.js';
import {authorizeIntake, intakeItem} from '../../../_utils/intake-drafts.js';

export async function onRequestGet({request, env, params}) {
  const session = await authorizeIntake(request, env);
  if (session.response) return session.response;
  const now = Math.floor(Date.now() / 1000), user = session.user.id;
  const batch = await env.DB.prepare(`SELECT id, status, version, created_at AS createdAt, updated_at AS updatedAt,
    expires_at AS expiresAt FROM intake_batches WHERE id = ? AND user_id = ? AND status = 'active' AND expires_at > ?`)
    .bind(params.id, user, now).first();
  if (!batch) return error('Batch not found.', 404);
  const items = await env.DB.prepare(`SELECT * FROM intake_items WHERE batch_id = ? AND user_id = ? AND deleted_at IS NULL ORDER BY position, created_at`)
    .bind(batch.id, user).all();
  const images = await env.DB.prepare(`SELECT item_id AS itemId, side, content_type AS contentType, byte_size AS byteSize, version
    FROM intake_images WHERE user_id = ? AND item_id IN (SELECT id FROM intake_items WHERE batch_id = ? AND user_id = ? AND deleted_at IS NULL)`)
    .bind(user, batch.id, user).all();
  return json({batch, items: (items.results || []).map(intakeItem), images: images.results || []});
}
