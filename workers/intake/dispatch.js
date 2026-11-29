import {claimIntakeJob} from '../../functions/_utils/intake-scheduler.js';
import {failIntakeJob} from '../../functions/_utils/intake-job-failures.js';

async function delay(db, ms) {
  const deadline = Date.now() + ms;
  do {
    await new Promise(resolve => setTimeout(resolve, Math.min(200, Math.max(1, deadline - Date.now()))));
    // A D1 round trip advances the Workers clock even when timers fire early.
    await db.prepare('SELECT 1 AS ready').first();
  } while (Date.now() < deadline);
}

async function waitForStart(db, job, wait) {
  for (let attempt = 0; attempt < 300; attempt++) {
    const row = await db.prepare('SELECT state FROM intake_dispatch_signals WHERE job_id = ? AND lease_token = ?')
      .bind(job.id, job.token).first();
    if (row?.state !== 'waiting') return row?.state || 'skipped';
    await wait(200);
  }
  const expired = await db.prepare(`UPDATE intake_dispatch_signals SET state = 'skipped', updated_at = ?
    WHERE job_id = ? AND lease_token = ? AND state = 'waiting'`)
    .bind(Math.floor(Date.now() / 1000), job.id, job.token).run();
  if (!expired.meta?.changes) return (await db.prepare('SELECT state FROM intake_dispatch_signals WHERE job_id = ? AND lease_token = ?')
    .bind(job.id, job.token).first())?.state || 'skipped';
  await failIntakeJob(db, job, {code:'workflow_start_failed'}, 1, Math.floor(Date.now() / 1000));
  return 'skipped';
}

export async function dispatchIntake(env, options = {}) {
  const claim = options.claim || claimIntakeJob, wait = options.wait || (ms => delay(env.DB, ms));
  const random = options.random || Math.random, maxRunning = options.maxRunning || 100;
  const launch = options.launch || (job => env.INTAKE_EXECUTION.create({id:job.token, params:job}));
  const signal = options.signal || (job => waitForStart(env.DB, job, wait));
  while (true) {
    const nowMs = Date.now(), now = Math.floor(nowMs / 1000);
    const job = await claim(env.DB, now, 0, 300, maxRunning, nowMs);
    if (!job) {
      const pending = await env.DB.prepare(`SELECT next_dispatch_ms FROM intake_rate_state WHERE id = 1 AND next_dispatch_ms > ?
        AND EXISTS (SELECT 1 FROM intake_jobs WHERE status IN ('queued','waiting') AND next_attempt_at <= ?)`)
        .bind(nowMs, now).first();
      if (!pending) return;
      if (pending.next_dispatch_ms - nowMs > 2500) return;
      await wait(Math.max(1, pending.next_dispatch_ms - nowMs));
      continue;
    }
    await env.DB.prepare(`INSERT INTO intake_dispatch_signals(job_id, lease_token, state, updated_at)
      VALUES (?, ?, 'waiting', ?)`).bind(job.id, job.token, now).run();
    try { await launch(job); }
    catch (cause) {
      await failIntakeJob(env.DB, job, {code:'workflow_start_failed'}, 1, Math.floor(Date.now() / 1000));
      await env.DB.prepare("UPDATE intake_dispatch_signals SET state = 'skipped', updated_at = ? WHERE job_id = ? AND lease_token = ? AND state = 'waiting'")
        .bind(Math.floor(Date.now() / 1000), job.id, job.token).run();
      continue;
    }
    if (await signal(job) === 'started') await wait(1000 + Math.floor(random() * 1001));
  }
}
