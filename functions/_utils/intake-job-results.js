import {formatFirstEdition} from '../../src/utils/first-edition.js';
import {parseObject} from './intake-drafts.js';
import {mergeIntakeReading, readingIsCurrent} from './intake-reading-merge.js';

async function currentItem(db, job, id, now) {
  return db.prepare(`SELECT i.*, ji.image_version AS queued_image_version, ji.field_versions_json AS queued_versions
    FROM intake_items i JOIN intake_job_items ji ON ji.item_id = i.id AND ji.user_id = i.user_id
    JOIN intake_jobs j ON j.id = ji.job_id AND j.user_id = ji.user_id
    JOIN intake_batches b ON b.id = i.batch_id AND b.user_id = i.user_id
    WHERE ji.job_id = ? AND i.id = ? AND i.user_id = ? AND i.queue_token = j.id
    AND j.status = 'running' AND j.lease_token = ? AND j.lease_expires_at > ? AND b.status = 'active' AND b.expires_at > ?`)
    .bind(job.id, id, job.userId, job.token, now, now).first();
}

export async function applyIntakeResult(db, job, id, result, now) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const item = await currentItem(db, job, id, now);
    if (!item || !readingIsCurrent(item, {image_version: item.queued_image_version})) return 'stale';
    const fields = result?.fields;
    if (!fields) return markUnreadable(db, job, item, now);
    const values = {...fields, setName: formatFirstEdition(fields.setName, fields.hasFirstEdition)};
    const merged = mergeIntakeReading(parseObject(item.draft_json), parseObject(item.field_versions_json), parseObject(item.queued_versions), values);
    const update = await db.prepare(`UPDATE intake_items SET draft_json = ?, reading_json = ?, reading_status = 'review',
      error_code = '', version = version + 1, updated_at = ? WHERE id = ? AND user_id = ? AND version = ?
      AND image_version = ? AND queue_token = ? AND deleted_at IS NULL AND save_status = 'draft' AND reading_status = 'reading'
      AND EXISTS (SELECT 1 FROM intake_jobs WHERE id = ? AND status = 'running' AND lease_token = ? AND lease_expires_at > ?)
      AND EXISTS (SELECT 1 FROM intake_batches WHERE id = intake_items.batch_id AND user_id = ? AND status = 'active' AND expires_at > ?)`)
      .bind(JSON.stringify(merged.draft), JSON.stringify({fields: values, applied: merged.applied}), now, item.id, job.userId, item.version,
        item.image_version, job.id, job.id, job.token, now, job.userId, now).run();
    if (update.meta?.changes) return 'applied';
  }
  return 'conflict';
}

async function markUnreadable(db, job, item, now) {
  const result = await db.prepare(`UPDATE intake_items SET reading_status = 'failed', error_code = 'card_unreadable', updated_at = ?
    WHERE id = ? AND user_id = ? AND image_version = ? AND queue_token = ? AND reading_status = 'reading' AND deleted_at IS NULL
    AND EXISTS (SELECT 1 FROM intake_jobs WHERE id = ? AND status = 'running' AND lease_token = ? AND lease_expires_at > ?)`)
    .bind(now, item.id, job.userId, item.image_version, job.id, job.id, job.token, now).run();
  return result.meta?.changes ? 'unreadable' : 'stale';
}

export async function finishIntakeJob(db, job, now) {
  const result = await db.prepare(`UPDATE intake_jobs SET status = 'done', lease_token = NULL, lease_expires_at = NULL, updated_at = ?
    WHERE id = ? AND user_id = ? AND status = 'running' AND lease_token = ? AND lease_expires_at > ?`)
    .bind(now, job.id, job.userId, job.token, now).run();
  return Boolean(result.meta?.changes);
}
