// Delivery may be repeated if a process stops after send but before the update.
// The consumer must claim work atomically and treat wake messages as hints.
export async function dispatchIntakeOutbox(db, queue, now, limit = 50) {
  const result = await db.prepare(`SELECT id, job_id FROM intake_outbox WHERE status = 'pending' AND next_attempt_at <= ?
    ORDER BY created_at, id LIMIT ?`).bind(now, Math.max(1, Math.min(100, limit))).all();
  let sent = 0, failed = 0;
  for (const row of result.results || []) {
    try {
      await queue.send({type: 'intake-wake', outboxId: row.id});
      await db.prepare("UPDATE intake_outbox SET status = 'sent', sent_at = ? WHERE id = ? AND status = 'pending'")
        .bind(now, row.id).run();
      sent++;
    } catch {
      failed++;
      await db.prepare("UPDATE intake_outbox SET next_attempt_at = ? WHERE id = ? AND status = 'pending'")
        .bind(now + 60, row.id).run();
    }
  }
  return {sent, failed};
}
