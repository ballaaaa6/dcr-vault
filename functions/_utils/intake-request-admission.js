export async function admitIntakeRequest(db, job) {
  for (let attempt = 0; attempt < 150; attempt++) {
    const now = Date.now(), seconds = Math.floor(now / 1000);
    const row = await db.prepare(`UPDATE intake_rate_state SET next_dispatch_ms = ? WHERE id = 1
      AND next_dispatch_ms <= ? AND next_allowed_at <= ? AND COALESCE(interactive_expires_at, 0) <= ?
      AND EXISTS (SELECT 1 FROM intake_jobs WHERE id = ? AND user_id = ? AND status = 'running' AND lease_token = ? AND lease_expires_at > ?)
      RETURNING id`).bind(now + 1000 + Math.floor(Math.random() * 1001), now, seconds, seconds,
        job.id, job.userId, job.token, seconds).first();
    if (row) return;
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  throw Object.assign(new Error('Reading request admission timed out'), {code:'timeout'});
}
