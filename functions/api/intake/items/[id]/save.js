import {capacityResponse} from '../../../../_utils/vault-capacity.js';
import {error, json} from '../../../../_utils/http.js';
import {authorizeIntake, readDraftBody} from '../../../../_utils/intake-drafts.js';
import {createIntakeCard} from '../../../../_utils/intake-save.js';
import {saveIntakeImages} from '../../../../_utils/intake-save-images.js';

async function findItem(db, id, user, now) {
  return db.prepare(`SELECT i.*, EXISTS (
    SELECT 1 FROM intake_images img WHERE img.item_id = i.id AND img.user_id = i.user_id AND img.side = 'front'
  ) AS has_front FROM intake_items i JOIN intake_batches b ON b.id = i.batch_id AND b.user_id = i.user_id
    WHERE i.id = ? AND i.user_id = ? AND i.deleted_at IS NULL AND b.status = 'active' AND b.expires_at > ?`)
    .bind(id, user, now).first();
}

async function transferImages(env, item, user) {
  const token = crypto.randomUUID(), now = Math.floor(Date.now() / 1000);
  const claim = await env.DB.prepare(`UPDATE intake_items SET save_lease_token = ?, save_lease_expires_at = ?
    WHERE id = ? AND user_id = ? AND save_status = 'images_pending' AND deleted_at IS NULL
    AND EXISTS (SELECT 1 FROM intake_batches b WHERE b.id = intake_items.batch_id AND b.user_id = intake_items.user_id AND b.status = 'active' AND b.expires_at > ?)
    AND (save_lease_token IS NULL OR save_lease_expires_at <= ?)`)
    .bind(token,now + 600,item.id,user,now,now).run();
  if (!claim.meta?.changes) return {busy:true};
  try {
    const failed = await saveIntakeImages(env, item, user, token);
    if (failed.length) return {failed};
    const finished = await env.DB.prepare(`UPDATE intake_items SET save_status = 'saved', updated_at = ?
      WHERE id = ? AND user_id = ? AND save_status = 'images_pending' AND save_lease_token = ? AND deleted_at IS NULL AND saved_card_id IS NOT NULL AND save_lease_expires_at > ?
      AND EXISTS (SELECT 1 FROM intake_batches b WHERE b.id = intake_items.batch_id AND b.user_id = intake_items.user_id AND b.status = 'active' AND b.expires_at > ?)`)
      .bind(Math.floor(Date.now()/1000),item.id,user,token,Math.floor(Date.now()/1000),Math.floor(Date.now()/1000)).run();
    return finished.meta?.changes ? {saved:true} : {busy:true};
  } finally {
    await env.DB.prepare('UPDATE intake_items SET save_lease_token = NULL, save_lease_expires_at = NULL WHERE id = ? AND user_id = ? AND save_lease_token = ?')
      .bind(item.id,user,token).run();
  }
}

export async function onRequestPost({request, env, params}) {
  const session = await authorizeIntake(request, env, true);
  if (session.response) return session.response;
  const body = await readDraftBody(request);
  if (!Number.isSafeInteger(body?.version) || body.version < 0) return error('A valid draft version is required.');
  const now = Math.floor(Date.now() / 1000), user = session.user.id;
  let item = await findItem(env.DB, params.id, user, now);
  if (!item) return error('Card draft not found.', 404);
  if (item.save_status === 'saved') return item.saved_card_id ? json({cardId:item.saved_card_id, status:'saved'}) : error('This card was removed from your vault.', 410);
  if (item.save_status === 'draft') {
    if (item.version !== body.version) return json({error:'This card changed. Reload and try again.', code:'draft_changed'}, 409);
    if (!item.has_front) return json({error:'Add a front image first.', code:'front_image_required'}, 400);
    const result = await createIntakeCard(env.DB, item, user, now);
    if (result.error === 'vault_capacity_reached') return capacityResponse();
    if (result.error === 'missing_fields') return json({error:'Complete the required card details and enter a valid Cert number.', code:'missing_fields'}, 400);
    if (result.error === 'cert_conflict') return json({error:'This Cert number is already used. Choose another number.', code:'cert_conflict'}, 409);
    if (result.error) return json({error:'This card changed. Reload and try again.', code:'draft_changed'}, 409);
    item = await findItem(env.DB, params.id, user, now);
  }
  if (!item?.saved_card_id || item.save_status !== 'images_pending') return error('Card save is not available.', 409);
  const result = await transferImages(env, item, user);
  if (result.busy) return json({error:'Photos are already being transferred. Try again shortly.',code:'transfer_busy'},409);
  if (result.failed) return json({cardId:item.saved_card_id, status:'images_pending', failedImages:result.failed});
  return json({cardId:item.saved_card_id, status:'saved'});
}
