import {error, json} from '../../../../_utils/http.js';
import {authorizeIntake} from '../../../../_utils/intake-drafts.js';

export async function onRequestPost({request, env, params}) {
  const session = await authorizeIntake(request, env, true);
  if (session.response) return session.response;
  const now = Math.floor(Date.now()/1000), user = session.user.id;
  const batch = await env.DB.prepare("SELECT id FROM intake_batches WHERE id = ? AND user_id = ? AND status = 'active' AND expires_at > ?")
    .bind(params.id, user, now).first();
  if (!batch) return error('Batch not found.', 404);
  const result = await env.DB.prepare(`UPDATE intake_items SET reading_status = 'idle', queue_token = NULL, error_code = '', updated_at = ?
    WHERE batch_id = ? AND user_id = ? AND deleted_at IS NULL AND save_status = 'draft' AND reading_status IN ('queued', 'reading')`)
    .bind(now, batch.id, user).run();
  return json({cancelled:result.meta?.changes || 0});
}
