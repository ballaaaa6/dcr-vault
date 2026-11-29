
// A malformed pair becomes separate jobs, each still requiring a scheduler lease.
export async function splitIntakeJob(db, job, rows, now) {
  if (rows.length !== 2) return false;
  const statements = [];
  for (const row of rows) {
    const child = crypto.randomUUID();
    statements.push(db.prepare(`UPDATE intake_items SET queue_token = ?, reading_status = 'queued', updated_at = ?
      WHERE id = ? AND user_id = ? AND queue_token = ? AND reading_status = 'reading' AND deleted_at IS NULL AND save_status = 'draft'
      AND EXISTS (SELECT 1 FROM intake_job_items WHERE job_id = ? AND item_id = intake_items.id AND image_version = intake_items.image_version)
      AND EXISTS (SELECT 1 FROM intake_jobs WHERE id = ? AND status = 'running' AND lease_token = ? AND lease_expires_at > ?)`)
      .bind(child, now, row.id, job.userId, job.id, job.id, job.id, job.token, now));
    statements.push(db.prepare(`INSERT INTO intake_jobs(id,user_id,status,next_attempt_at,model,contract_version,created_at,updated_at)
      SELECT ?, user_id, 'queued', ?, ?, ?, ?, ? FROM intake_items WHERE id = ? AND user_id = ? AND queue_token = ?`)
      .bind(child, now, row.model, row.contract_version, now, now, row.id, job.userId, child));
    statements.push(db.prepare(`INSERT INTO intake_job_items(job_id,item_id,user_id,image_version,field_versions_json)
      SELECT ?, ji.item_id, ji.user_id, ji.image_version, ji.field_versions_json FROM intake_job_items ji
      JOIN intake_items i ON i.id = ji.item_id AND i.user_id = ji.user_id
      WHERE ji.job_id = ? AND ji.item_id = ? AND ji.user_id = ? AND i.queue_token = ?`)
      .bind(child, job.id, row.id, job.userId, child));
    statements.push(db.prepare(`INSERT INTO intake_outbox(id,job_id,next_attempt_at,created_at)
      SELECT ?, id, ?, ? FROM intake_jobs WHERE id = ? AND user_id = ?`).bind(crypto.randomUUID(), now, now, child, job.userId));
  }
  statements.push(db.prepare(`UPDATE intake_jobs SET status = 'done', error_code = 'split_pair', lease_token = NULL, lease_expires_at = NULL, updated_at = ?
    WHERE id = ? AND user_id = ? AND status = 'running' AND lease_token = ? AND lease_expires_at > ?`)
    .bind(now, job.id, job.userId, job.token, now));
  const results = await db.batch(statements);
  return Boolean(results.at(-1).meta?.changes);
}
