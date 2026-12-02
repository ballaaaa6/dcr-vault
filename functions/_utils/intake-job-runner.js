import {analyzeBatchWithGemini} from './gemini-batch-reader.js';
import {applyIntakeResult, finishIntakeJob} from './intake-job-results.js';
import {failIntakeJob} from './intake-job-failures.js';
import {splitIntakeJob} from './intake-job-split.js';
import {digestImage} from './intake-images.js';
import {intakeStorage} from './intake-oracle-storage.js';
import {admitIntakeRequest} from './intake-request-admission.js';

const nowSeconds = () => Math.floor(Date.now() / 1000);

async function getJobInputs(env, job, now) {
  const result = await env.DB.prepare(`SELECT i.id, im.object_key, im.content_type, im.byte_size, im.sha256, j.attempt_count, j.model, j.contract_version
    FROM intake_jobs j JOIN intake_job_items ji ON ji.job_id = j.id AND ji.user_id = j.user_id
    JOIN intake_items i ON i.id = ji.item_id AND i.user_id = ji.user_id
    JOIN intake_batches b ON b.id = i.batch_id AND b.user_id = i.user_id
    JOIN intake_images im ON im.item_id = i.id AND im.user_id = i.user_id AND im.side = 'front'
    WHERE j.id = ? AND j.user_id = ? AND j.status = 'running' AND j.lease_token = ? AND j.lease_expires_at > ?
    AND i.queue_token = j.id AND i.reading_status = 'reading' AND i.deleted_at IS NULL AND i.save_status = 'draft'
    AND i.image_version = ji.image_version AND b.status = 'active' AND b.expires_at > ? ORDER BY i.position`)
    .bind(job.id, job.userId, job.token, now, now).all();
  return result.results || [];
}

async function loadImages(bucket, rows) {
  const images = [], invalid = [];
  for (const row of rows) {
    let object;
    try { object = await bucket.get(row.object_key); } catch { throw Object.assign(new Error('storage unavailable'), {code:'storage_unavailable'}); }
    if (!object) {invalid.push({id:row.id,code:'image_missing'}); continue;}
    let body;
    try { body = new Uint8Array(await object.arrayBuffer()); }
    catch { throw Object.assign(new Error('storage unavailable'), {code:'storage_unavailable'}); }
    if (body.length !== row.byte_size || await digestImage(body) !== row.sha256) {invalid.push({id:row.id,code:'image_invalid'}); continue;}
    images.push({id: row.id, contentType: row.content_type, body});
  }
  return {images, invalid};
}

async function failImage(db, job, entry, now) {
  await db.prepare(`UPDATE intake_items SET reading_status = 'failed', error_code = ?, updated_at = ?
    WHERE id = ? AND user_id = ? AND queue_token = ? AND reading_status = 'reading' AND deleted_at IS NULL AND save_status = 'draft'
    AND EXISTS (SELECT 1 FROM intake_job_items WHERE job_id = ? AND item_id = intake_items.id AND image_version = intake_items.image_version)
    AND EXISTS (SELECT 1 FROM intake_jobs WHERE id = ? AND status = 'running' AND lease_token = ? AND lease_expires_at > ?)`)
    .bind(entry.code, now, entry.id, job.userId, job.id, job.id, job.id, job.token, now).run();
}

export async function runIntakeJob(env, job, onRequestStart = () => {}) {
  const rows = await getJobInputs(env, job, nowSeconds());
  if (!rows.length) { await finishIntakeJob(env.DB, job, nowSeconds()); return 'empty'; }
  let images = [];
  try {
    const loaded = await loadImages(intakeStorage(env), rows);
    images = loaded.images; const {invalid} = loaded;
    for (const entry of invalid) await failImage(env.DB, job, entry, nowSeconds());
    if (!images.length) { await finishIntakeJob(env.DB, job, nowSeconds()); return 'empty'; }
    let signalled = false;
    const beforeRequest = async (recovery = false) => {
      await admitIntakeRequest(env.DB, job);
      const current = await getJobInputs(env, job, nowSeconds());
      if (current.length !== images.length || images.some(image => !current.some(row => row.id === image.id))) {
        throw Object.assign(new Error('Reading was cancelled or changed'), {code:'reading_changed'});
      }
      if (!recovery && !signalled) { await onRequestStart(); signalled = true; }
    };
    job.readingStartedAt = Date.now();
    const results = await analyzeBatchWithGemini(env, images, crypto.randomUUID(), rows[0].model, rows[0].contract_version, beforeRequest);
    for (const image of images) {
      const outcome = await applyIntakeResult(env.DB, job, image.id, results.get(image.id), nowSeconds());
      if (outcome === 'conflict') throw Object.assign(new Error('draft changed repeatedly'), {code:'draft_conflict'});
    }
    await finishIntakeJob(env.DB, job, nowSeconds());
    return 'done';
  } catch (cause) {
    if (images.length > 1 && ['ambiguous_batch', 'batch_too_large'].includes(cause?.code)) {
      if (await splitIntakeJob(env.DB, job, rows, nowSeconds())) return 'split';
    }
    await failIntakeJob(env.DB, job, cause, rows[0].attempt_count, nowSeconds());
    return 'failed';
  }
}
