import {error, json} from '../../../../_utils/http.js';
import {authorizeIntake} from '../../../../_utils/intake-drafts.js';

export async function onRequestPost({request, env, params}) {
  const session = await authorizeIntake(request, env, true);
  if (session.response) return session.response;
  const now = Math.floor(Date.now()/1000), user = session.user.id;
  const result = await env.DB.prepare(`UPDATE intake_batches SET status = 'completed', version = version + 1, updated_at = ?
    WHERE id = ? AND user_id = ? AND status = 'active' AND expires_at > ?
    AND NOT EXISTS (SELECT 1 FROM intake_items WHERE batch_id = intake_batches.id AND user_id = ?
      AND deleted_at IS NULL AND save_status != 'saved')`)
    .bind(now, params.id, user, now, user).run();
  if (result.meta?.changes) return json({ok:true});
  const batch = await env.DB.prepare("SELECT id FROM intake_batches WHERE id = ? AND user_id = ? AND status = 'active' AND expires_at > ?")
    .bind(params.id, user, now).first();
  return batch ? error('Save or remove every draft card before starting a new batch.', 409) : error('Batch not found.', 404);
}
