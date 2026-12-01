import {BATCH_READING_VERSION} from './batch-reading-contract.js';
import {BATCH_MAX_IMAGE_BYTES} from './gemini-batch-reader.js';
import {MODEL} from './gemini-card-reader.js';

export function groupIntakeItems(items, pairEnabled, random = Math.random) {
  const groups = []; let target = 0;
  for (const item of items) {
    const last = groups.at(-1);
    if (pairEnabled && last && last.length < target && last.reduce((sum, entry) => sum + entry.byteSize, 0) + item.byteSize <= BATCH_MAX_IMAGE_BYTES) last.push(item);
    else {
      groups.push([item]);
      target = pairEnabled ? 2 + Math.floor(random() * 3) : 1;
    }
  }
  return groups;
}

// The token ties the claims, job and outbox to one atomic D1 batch.
export async function enqueueIntakeGroup(db, user, batchId, items, now) {
  const job = crypto.randomUUID(), token = job, ids = JSON.stringify(items.map(item => item.id));
  const claim = db.prepare(`UPDATE intake_items SET reading_status = 'queued', queue_token = ?, error_code = '', updated_at = ?
    WHERE user_id = ? AND batch_id = ? AND id IN (SELECT value FROM json_each(?)) AND
    (SELECT count(*) FROM intake_items i JOIN intake_images im ON im.item_id = i.id AND im.user_id = i.user_id AND im.side = 'front'
      JOIN intake_batches b ON b.id = i.batch_id AND b.user_id = i.user_id
      WHERE i.user_id = ? AND i.batch_id = ? AND i.id IN (SELECT value FROM json_each(?))
      AND i.deleted_at IS NULL AND i.save_status = 'draft' AND i.reading_status IN ('idle','review','failed')
      AND b.status = 'active' AND b.expires_at > ?) = ?`)
    .bind(token, now, user, batchId, ids, user, batchId, ids, now, items.length);
  const jobStatement = db.prepare(`INSERT INTO intake_jobs(id,user_id,status,next_attempt_at,model,contract_version,created_at,updated_at)
    SELECT ?, ?, 'queued', ?, ?, ?, ?, ? WHERE (SELECT count(*) FROM intake_items WHERE queue_token = ? AND user_id = ?) = ?`)
    .bind(job, user, now, MODEL, BATCH_READING_VERSION, now, now, token, user, items.length);
  const jobItems = db.prepare(`INSERT INTO intake_job_items(job_id,item_id,user_id,image_version,field_versions_json)
    SELECT ?, id, user_id, image_version, field_versions_json FROM intake_items
    WHERE queue_token = ? AND user_id = ? AND EXISTS (SELECT 1 FROM intake_jobs WHERE id = ? AND user_id = ?)`)
    .bind(job, token, user, job, user);
  const outbox = db.prepare(`INSERT INTO intake_outbox(id,job_id,next_attempt_at,created_at)
    SELECT ?, id, ?, ? FROM intake_jobs WHERE id = ? AND user_id = ?`).bind(crypto.randomUUID(), now, now, job, user);
  const results = await db.batch([claim, jobStatement, jobItems, outbox]);
  return results[1].meta?.changes ? job : null;
}
