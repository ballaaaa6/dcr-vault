const retryable = new Set(['quota', 'timeout', 'network_error', 'upstream', 'storage_unavailable']);

export async function failIntakeJob(db, job, cause, attemptCount, now) {
  const code = String(cause?.code || 'unknown').slice(0, 60);
  const retry = retryable.has(code) && attemptCount < 3;
  const delay = code === 'quota' ? 300 : Math.min(300, 30 * 2 ** Math.max(0, attemptCount - 1));
  const items = db.prepare(`UPDATE intake_items SET reading_status = ?, error_code = ?, updated_at = ?
    WHERE user_id = ? AND queue_token = ? AND reading_status = 'reading' AND save_status = 'draft' AND deleted_at IS NULL
    AND EXISTS (SELECT 1 FROM intake_jobs WHERE id = ? AND status = 'running' AND lease_token = ? AND lease_expires_at > ?)`)
    .bind(retry ? 'queued' : 'failed', code, now, job.userId, job.id, job.id, job.token, now);
  const status = db.prepare(`UPDATE intake_jobs SET status = ?, error_code = ?, next_attempt_at = ?, lease_token = NULL,
    lease_expires_at = NULL, updated_at = ? WHERE id = ? AND user_id = ? AND status = 'running' AND lease_token = ? AND lease_expires_at > ?`)
    .bind(retry ? 'waiting' : 'failed', code, now + delay, now, job.id, job.userId, job.token, now);
  const statements = [items, status];
  if (code === 'quota' && cause?.keyId) statements.push(db.prepare(`INSERT INTO intake_key_cooldowns(key_id, retry_after)
    SELECT ?, ? WHERE EXISTS (SELECT 1 FROM intake_jobs WHERE id = ? AND user_id = ? AND status IN ('waiting','failed') AND updated_at = ?)
    ON CONFLICT(key_id) DO UPDATE SET retry_after = MAX(retry_after, excluded.retry_after)`)
    .bind(cause.keyId, now + delay, job.id, job.userId, now));
  const results = await db.batch(statements);
  return Boolean(results[1].meta?.changes);
}
