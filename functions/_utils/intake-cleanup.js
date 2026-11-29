// Expire metadata first; objects are deleted only after no image row references them.
export async function expireIntakeDrafts(db, now) {
  await db.batch([
    db.prepare("UPDATE intake_batches SET status = 'expired', version = version + 1 WHERE status = 'active' AND expires_at <= ?").bind(now),
    db.prepare(`UPDATE intake_jobs SET status = 'cancelled', lease_token = NULL, lease_expires_at = NULL, updated_at = ?
      WHERE status IN ('queued', 'running', 'waiting') AND EXISTS (SELECT 1 FROM intake_job_items ji
      JOIN intake_items i ON i.id = ji.item_id JOIN intake_batches b ON b.id = i.batch_id
      WHERE ji.job_id = intake_jobs.id AND b.status = 'expired')`).bind(now),
    db.prepare(`DELETE FROM intake_images WHERE EXISTS (SELECT 1 FROM intake_items i JOIN intake_batches b ON b.id = i.batch_id
      WHERE i.id = intake_images.item_id AND (i.deleted_at IS NOT NULL OR b.status IN ('expired', 'cancelled', 'completed')))`).bind()
  ]);
}

export async function collectIntakeObjects(db, bucket, now, limit = 100) {
  const result = await db.prepare(`SELECT object_key FROM intake_object_cleanup c WHERE c.not_before <= ?
    AND NOT EXISTS (SELECT 1 FROM intake_images i WHERE i.object_key = c.object_key) ORDER BY c.not_before LIMIT ?`)
    .bind(now, Math.max(1, Math.min(100, limit))).all();
  let removed = 0, failed = 0;
  for (const {object_key: key} of result.results || []) {
    try {
      await bucket.delete(key);
      await db.prepare(`DELETE FROM intake_object_cleanup WHERE object_key = ?
        AND NOT EXISTS (SELECT 1 FROM intake_images WHERE object_key = ?)`)
        .bind(key, key).run();
      removed++;
    } catch { failed++; }
  }
  return {removed, failed};
}
