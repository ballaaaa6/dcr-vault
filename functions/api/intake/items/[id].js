import {recordIntakeEdit} from '../../../_utils/intake-reading-log.js';
import {error, json} from '../../../_utils/http.js';
import {authorizeIntake, cleanDraftPatch, DRAFT_TTL_SECONDS, intakeItem, parseObject, readDraftBody} from '../../../_utils/intake-drafts.js';

async function findItem(db, id, user, now) {
  return db.prepare(`SELECT i.* FROM intake_items i JOIN intake_batches b ON b.id = i.batch_id AND b.user_id = i.user_id
    WHERE i.id = ? AND i.user_id = ? AND i.deleted_at IS NULL AND b.status = 'active' AND b.expires_at > ?`)
    .bind(id, user, now).first();
}

export async function onRequestPatch({request, env, params}) {
  const session = await authorizeIntake(request, env, true);
  if (session.response) return session.response;
  const body = await readDraftBody(request), patch = cleanDraftPatch(body?.fields);
  if (!patch || !Number.isSafeInteger(body?.version) || body.version < 0) return error('Invalid draft update.');
  const now = Math.floor(Date.now() / 1000), user = session.user.id;
  const item = await findItem(env.DB, params.id, user, now);
  if (!item) return error('Card draft not found.', 404);
  if (item.save_status !== 'draft') return error('This card is already being saved or was saved.', 409);
  if (item.version !== body.version) return json({error: 'This card changed in another session.', code: 'draft_changed', item: intakeItem(item)}, 409);
  const previous = parseObject(item.draft_json);
  if (Object.hasOwn(patch, 'game') && previous.game && patch.game !== previous.game) {
    if (!Object.hasOwn(patch, 'category')) patch.category = '';
    if (!Object.hasOwn(patch, 'colorElements')) patch.colorElements = [];
    if (!Object.hasOwn(patch, 'subtypeDetail')) patch.subtypeDetail = '';
  }
  const draft = {...previous, ...patch}, versions = parseObject(item.field_versions_json);
  for (const key of Object.keys(patch)) versions[key] = item.version + 1;
  const result = await env.DB.prepare(`UPDATE intake_items SET draft_json = ?, field_versions_json = ?, version = version + 1, updated_at = ?
    WHERE id = ? AND user_id = ? AND version = ? AND deleted_at IS NULL AND save_status = 'draft'
    AND EXISTS (SELECT 1 FROM intake_batches b WHERE b.id = intake_items.batch_id AND b.user_id = ? AND b.status = 'active' AND b.expires_at > ?)`)
    .bind(JSON.stringify(draft), JSON.stringify(versions), now, item.id, user, item.version, user, now).run();
  if (!result.meta?.changes) {
    const latest = await findItem(env.DB, params.id, user, now);
    return json({error: 'This card changed in another session.', code: 'draft_changed', ...(latest ? {item:intakeItem(latest)} : {})}, 409);
  }
  await recordIntakeEdit(env.DB, user, item.id, parseObject(item.reading_json).logId, patch, now);
  await env.DB.prepare("UPDATE intake_batches SET updated_at = ?, expires_at = ? WHERE id = ? AND user_id = ? AND status = 'active'")
    .bind(now, now + DRAFT_TTL_SECONDS, item.batch_id, user).run();
  return json({item: intakeItem({...item, draft_json: JSON.stringify(draft), field_versions_json: JSON.stringify(versions), version: item.version + 1, updated_at: now})});
}

export async function onRequestDelete({request, env, params}) {
  const session = await authorizeIntake(request, env, true);
  if (session.response) return session.response;
  const now = Math.floor(Date.now() / 1000), user = session.user.id;
  const item = await findItem(env.DB, params.id, user, now);
  if (!item) return error('Card draft not found.', 404);
  if (!['draft', 'saved', 'images_pending'].includes(item.save_status)) return error('A card being saved cannot be removed from here.', 409);
  const result = await env.DB.prepare(`UPDATE intake_items SET deleted_at = ?, reading_status = 'cancelled', save_lease_token = NULL, save_lease_expires_at = NULL,
    image_version = image_version + 1, version = version + 1, updated_at = ?
    WHERE id = ? AND user_id = ? AND deleted_at IS NULL AND save_status IN ('draft', 'saved', 'images_pending')`)
    .bind(now, now, item.id, user).run();
  return result.meta?.changes ? json({ok: true}) : error('This card changed. Reload and try again.', 409);
}
