import {error, json} from '../../../../_utils/http.js';
import {authorizeIntake, MAX_ITEMS_PER_REQUEST, readDraftBody} from '../../../../_utils/intake-drafts.js';
import {enqueueIntakeGroup, groupIntakeItems} from '../../../../_utils/intake-enqueue.js';
import {dispatchIntakeOutbox} from '../../../../_utils/intake-outbox.js';

export async function onRequestPost({request, env, params}) {
  const session = await authorizeIntake(request, env, true);
  if (session.response) return session.response;
  if ((!env.INTAKE_IMAGES && !env.ORCL_MEDIA_ORIGIN) || !env.INTAKE_QUEUE) return error('Card reading queue is not configured.', 503);
  const body = await readDraftBody(request), ids = body?.itemIds;
  if (!Array.isArray(ids) || !ids.length || ids.length > MAX_ITEMS_PER_REQUEST ||
      ids.some(id => typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) || new Set(ids).size !== ids.length) return error('Choose valid cards to identify.');
  const user = session.user.id, now = Math.floor(Date.now() / 1000);
  const batch = await env.DB.prepare("SELECT id FROM intake_batches WHERE id = ? AND user_id = ? AND status = 'active' AND expires_at > ?")
    .bind(params.id, user, now).first();
  if (!batch) return error('Batch not found.', 404);
  const rows = await env.DB.prepare(`SELECT i.id, im.byte_size AS byteSize FROM intake_items i
    JOIN intake_images im ON im.item_id = i.id AND im.user_id = i.user_id AND im.side = 'front'
    WHERE i.user_id = ? AND i.batch_id = ? AND i.id IN (SELECT value FROM json_each(?))
    AND i.deleted_at IS NULL AND i.save_status = 'draft' AND i.reading_status IN ('idle','review','failed') ORDER BY i.position`)
    .bind(user, batch.id, JSON.stringify(ids)).all();
  const items = rows.results || [], groups = groupIntakeItems(items, env.INTAKE_PAIR_READINGS === 'true');
  const queued = [], skipped = ids.filter(id => !items.some(item => item.id === id));
  for (const group of groups) {
    const job = await enqueueIntakeGroup(env.DB, user, batch.id, group, now);
    if (job) queued.push(...group.map(item => item.id));
    else if (group.length === 2) {
      for (const item of group) {
        if (await enqueueIntakeGroup(env.DB, user, batch.id, [item], now)) queued.push(item.id);
        else skipped.push(item.id);
      }
    } else skipped.push(...group.map(item => item.id));
  }
  // A scheduled dispatcher also retries if the response ends before delivery.
  try { await dispatchIntakeOutbox(env.DB, env.INTAKE_QUEUE, now); }
  catch { console.error('Intake outbox dispatch failed; scheduled retry is required.'); }
  return json({queued, skipped}, 202);
}
