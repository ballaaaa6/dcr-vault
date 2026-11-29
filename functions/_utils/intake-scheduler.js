// D1 serializes admission and distributes jobs by least-recently-served owner.
export async function claimIntakeJob(db, now, intervalSeconds, leaseSeconds = 120, maxRunning = 1, nowMs = now * 1000) {
  if (!Number.isInteger(intervalSeconds) || intervalSeconds < 0 || !Number.isInteger(leaseSeconds) || leaseSeconds < 60 ||
      !Number.isInteger(maxRunning) || maxRunning < 1 || maxRunning > 100) {
    throw new Error('Invalid intake scheduler configuration');
  }
  const token = crypto.randomUUID();
  const claim = db.prepare(`UPDATE intake_jobs SET status = 'running', lease_token = ?, lease_expires_at = ?,
    attempt_count = attempt_count + 1, updated_at = ? WHERE id = (
      SELECT j.id FROM intake_jobs j LEFT JOIN intake_fairness f ON f.user_id = j.user_id
      WHERE (j.status IN ('queued','waiting') AND j.next_attempt_at <= ? OR j.status = 'running' AND j.lease_expires_at <= ?)
        AND j.attempt_count < 3 ORDER BY COALESCE(f.served_seq, 0), j.created_at,
        COALESCE((SELECT MIN(i.position) FROM intake_job_items ji JOIN intake_items i
          ON i.id = ji.item_id AND i.user_id = ji.user_id WHERE ji.job_id = j.id AND ji.user_id = j.user_id), 2147483647), j.id LIMIT 1)
    AND (SELECT next_allowed_at FROM intake_rate_state WHERE id = 1) <= ?
    AND (SELECT next_dispatch_ms FROM intake_rate_state WHERE id = 1) <= ?
    AND NOT EXISTS (SELECT 1 FROM intake_rate_state WHERE id = 1 AND interactive_expires_at > ?)
    AND (SELECT COUNT(*) FROM intake_jobs WHERE status = 'running' AND lease_expires_at > ?) < ? RETURNING id, user_id`)
    .bind(token, now + leaseSeconds, now, now, now, now, nowMs, now, now, maxRunning);
  const rate = db.prepare(`UPDATE intake_rate_state SET next_allowed_at = ?, next_dispatch_ms = ?, dispatch_seq = dispatch_seq + 1
    WHERE id = 1 AND EXISTS (SELECT 1 FROM intake_jobs WHERE lease_token = ? AND status = 'running')`)
    .bind(now, nowMs + intervalSeconds * 1000, token);
  const fair = db.prepare(`INSERT INTO intake_fairness(user_id, served_seq)
    SELECT user_id, (SELECT dispatch_seq FROM intake_rate_state WHERE id = 1) FROM intake_jobs WHERE lease_token = ? AND status = 'running'
    ON CONFLICT(user_id) DO UPDATE SET served_seq = excluded.served_seq`).bind(token);
  const items = db.prepare(`UPDATE intake_items SET reading_status = 'reading', updated_at = ? WHERE queue_token =
    (SELECT id FROM intake_jobs WHERE lease_token = ? AND status = 'running') AND deleted_at IS NULL AND save_status = 'draft'
    AND EXISTS (SELECT 1 FROM intake_job_items ji WHERE ji.job_id = intake_items.queue_token AND ji.item_id = intake_items.id
      AND ji.image_version = intake_items.image_version)`).bind(now, token);
  const results = await db.batch([claim, rate, fair, items]);
  const row = results[0].results?.[0];
  return row ? {id: row.id, userId: row.user_id, token} : null;
}

export async function failExpiredIntakeLeases(db, now) {
  await db.batch([
    db.prepare(`UPDATE intake_items SET reading_status = 'failed', error_code = 'lease_expired', updated_at = ?
      WHERE reading_status = 'reading' AND queue_token IN (SELECT id FROM intake_jobs WHERE status = 'running'
      AND lease_expires_at <= ? AND attempt_count >= 3)`).bind(now, now),
    db.prepare(`UPDATE intake_jobs SET status = 'failed', error_code = 'lease_expired', lease_token = NULL, lease_expires_at = NULL,
      updated_at = ? WHERE status = 'running' AND lease_expires_at <= ? AND attempt_count >= 3`).bind(now, now)
  ]);
}
