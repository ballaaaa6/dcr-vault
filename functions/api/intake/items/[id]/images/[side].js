import {capacityError, capacityResponse} from '../../../../../_utils/vault-capacity.js';
import {error, json} from '../../../../../_utils/http.js';
import {readImageBody, supportedImageType} from '../../../../../_utils/images.js';
import {DRAFT_TTL_SECONDS} from '../../../../../_utils/intake-drafts.js';
import {intakeItem} from '../../../../../_utils/intake-drafts.js';
import {digestImage, imageScope, imageSignatureMatches} from '../../../../../_utils/intake-images.js';
import {intakeStorage} from '../../../../../_utils/intake-oracle-storage.js';

export async function onRequestGet({request, env, params}) {
  const scope = await imageScope(request, env, params, false);
  if (scope.response) return scope.response;
  const row = await env.DB.prepare('SELECT object_key, content_type FROM intake_images WHERE item_id = ? AND user_id = ? AND side = ?')
    .bind(scope.item.id, scope.user, scope.side).first();
  if (!row) return error('Draft photo not found.', 404);
  try {
    const object = await intakeStorage(env).get(row.object_key);
    if (!object) return error('Draft photo not found.', 404);
    return new Response(object.body, {headers: {'Content-Type': row.content_type, 'Cache-Control': 'private, no-store',
      'Content-Disposition': 'inline', 'X-Content-Type-Options': 'nosniff'}});
  } catch { return error('Draft image storage is unavailable.', 503); }
}

function imageStatements(db, scope, key, type, size, digest, token, expected) {
  const {item, user, side, now} = scope, front = side === 'front' ? 1 : 0;
  const claim = db.prepare(`UPDATE intake_items SET version = version + 1, image_version = image_version + ?, image_write_token = ?,
    draft_json = CASE WHEN ? THEN json_patch(draft_json, COALESCE((SELECT json_group_object(value, NULL)
      FROM json_each(intake_items.reading_json, '$.applied') WHERE COALESCE(json_extract(intake_items.field_versions_json, '$.' || value), 0) = 0), '{}')) ELSE draft_json END,
    reading_status = CASE WHEN ? THEN 'idle' ELSE reading_status END, reading_json = CASE WHEN ? THEN '{}' ELSE reading_json END,
    error_code = CASE WHEN ? THEN '' ELSE error_code END, updated_at = ? WHERE id = ? AND user_id = ? AND version = ?
    AND deleted_at IS NULL AND save_status = 'draft' AND EXISTS (SELECT 1 FROM intake_batches b WHERE b.id = intake_items.batch_id
    AND b.user_id = ? AND b.status = 'active' AND b.expires_at > ?)`)
    .bind(front, token, front, front, front, front, now, item.id, user, expected, user, now);
  const image = db.prepare(`INSERT INTO intake_images (item_id, user_id, side, object_key, content_type, byte_size, sha256, version, created_at)
    SELECT id, user_id, ?, ?, ?, ?, ?, version, ? FROM intake_items WHERE id = ? AND user_id = ? AND image_write_token = ?
    ON CONFLICT(item_id, side) DO UPDATE SET object_key = excluded.object_key, content_type = excluded.content_type,
    byte_size = excluded.byte_size, sha256 = excluded.sha256, version = excluded.version, created_at = excluded.created_at`)
    .bind(side, key, type, size, digest, now, item.id, user, token);
  const touch = db.prepare(`UPDATE intake_batches SET updated_at = ?, expires_at = ? WHERE id = ? AND user_id = ?
    AND EXISTS (SELECT 1 FROM intake_items WHERE id = ? AND user_id = ? AND image_write_token = ?)`)
    .bind(now, now + DRAFT_TTL_SECONDS, item.batch_id, user, item.id, user, token);
  return [claim, image, touch];
}

export async function onRequestDelete({request, env, params}) {
  const scope = await imageScope(request, env, params, true);
  if (scope.response) return scope.response;
  const version = request.headers.get('X-Intake-Version');
  if (version === null || !/^\d{1,15}$/.test(version) || !Number.isSafeInteger(Number(version))) return error('A valid draft version is required.');
  const token = crypto.randomUUID(), {item,user,side,now} = scope, front = side === 'front' ? 1 : 0;
  const claim = env.DB.prepare(`UPDATE intake_items SET version = version + 1, image_version = image_version + ?, image_write_token = ?,
    draft_json = CASE WHEN ? THEN json_patch(draft_json, COALESCE((SELECT json_group_object(value, NULL) FROM json_each(intake_items.reading_json, '$.applied')
      WHERE COALESCE(json_extract(intake_items.field_versions_json, '$.' || value), 0) = 0), '{}')) ELSE draft_json END,
    reading_status = CASE WHEN ? THEN 'idle' ELSE reading_status END, reading_json = CASE WHEN ? THEN '{}' ELSE reading_json END,
    error_code = CASE WHEN ? THEN '' ELSE error_code END, updated_at = ? WHERE id = ? AND user_id = ? AND version = ?
    AND deleted_at IS NULL AND save_status = 'draft' AND EXISTS (SELECT 1 FROM intake_images WHERE item_id = intake_items.id AND side = ?)
    AND EXISTS (SELECT 1 FROM intake_batches b WHERE b.id = intake_items.batch_id AND b.user_id = ? AND b.status = 'active' AND b.expires_at > ?)`)
    .bind(front,token,front,front,front,front,now,item.id,user,Number(version),side,user,now);
  const remove = env.DB.prepare(`DELETE FROM intake_images WHERE item_id = ? AND user_id = ? AND side = ?
    AND EXISTS (SELECT 1 FROM intake_items WHERE id = ? AND user_id = ? AND image_write_token = ?)`)
    .bind(item.id,user,side,item.id,user,token);
  const touch = env.DB.prepare(`UPDATE intake_batches SET updated_at = ?, expires_at = ? WHERE id = ? AND user_id = ?
    AND EXISTS (SELECT 1 FROM intake_items WHERE id = ? AND user_id = ? AND image_write_token = ?)`)
    .bind(now,now + DRAFT_TTL_SECONDS,item.batch_id,user,item.id,user,token);
  const results = await env.DB.batch([claim,remove,touch]);
  if (!results[0].meta?.changes) return json({error:'This card or photo changed. Reload and try again.',code:'draft_changed'},409);
  const updated = await env.DB.prepare('SELECT * FROM intake_items WHERE id = ? AND user_id = ?').bind(item.id,user).first();
  return json({ok:true,item:intakeItem(updated)});
}

export async function onRequestPut({request, env, params}) {
  const scope = await imageScope(request, env, params, true);
  if (scope.response) return scope.response;
  const versionText = request.headers.get('X-Intake-Version');
  if (versionText === null || !/^\d{1,15}$/.test(versionText)) return error('A valid draft version is required.', 400);
  const expected = Number(versionText);
  if (!Number.isSafeInteger(expected)) return error('A valid draft version is required.', 400);
  if (scope.item.save_status !== 'draft' || scope.item.version !== expected) return json({error: 'This card changed. Reload and try again.', code: 'draft_changed'}, 409);
  const type = supportedImageType(request.headers.get('content-type'));
  if (!type) return error('Choose a JPEG, PNG, or WebP image.');
  const image = await readImageBody(request);
  if (image.error) return error(image.error, image.error.includes('10 MB') ? 413 : 400);
  if (!imageSignatureMatches(image.body, type)) return error('The image contents do not match the selected file type.');
  const token = crypto.randomUUID(), extension = {'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[type];
  const key = `${scope.user}/${scope.item.id}/${scope.side}-${token}.${extension}`;
  const digest = await digestImage(image.body);
  // Keep the tracking record until cleanup deletes the unreferenced object.
  await env.DB.prepare(`INSERT INTO intake_object_cleanup (object_key, user_id, byte_size, not_before, created_at) VALUES (?, ?, ?, ?, ?)`)
    .bind(key, scope.user, image.body.length, scope.now + 3600, scope.now).run();
  try { await intakeStorage(env).put(key, image.body, {httpMetadata: {contentType: type}}); }
  catch { return error('Draft image storage is unavailable.', 503); }
  let results;
  try { results = await env.DB.batch(imageStatements(env.DB, scope, key, type, image.body.length, digest, token, expected)); }
  catch (cause) {
    if (!capacityError(cause)) throw cause;
    try { await intakeStorage(env).delete(key); } catch { /* The cleanup worker will retry. */ }
    return capacityResponse();
  }
  if (!results[0].meta?.changes) return json({error: 'This card changed. Reload and try again.', code: 'draft_changed'}, 409);
  const updated = await env.DB.prepare('SELECT * FROM intake_items WHERE id = ? AND user_id = ?').bind(scope.item.id, scope.user).first();
  return json({ok: true, side: scope.side, version: updated.version, imageVersion: updated.image_version, item: intakeItem(updated)});
}
