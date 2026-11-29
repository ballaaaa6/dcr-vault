import {claimIntakeJob, failExpiredIntakeLeases} from '../../functions/_utils/intake-scheduler.js';
import {runIntakeJob} from '../../functions/_utils/intake-job-runner.js';
import {dispatchIntakeOutbox} from '../../functions/_utils/intake-outbox.js';
import {collectIntakeObjects, expireIntakeDrafts} from '../../functions/_utils/intake-cleanup.js';
import {collectIntakeMedia} from '../../functions/_utils/intake-media-cleanup.js';
import {intakeStorage} from '../../functions/_utils/intake-oracle-storage.js';

function settings(env) {
  if (!env.DB || (!env.INTAKE_IMAGES && !env.ORCL_MEDIA_ORIGIN) || !env.INTAKE_QUEUE) {
    throw new Error('Intake worker is not configured');
  }
}

async function handleQueue(batch, env) {
  settings(env);
  for (const message of batch.messages) {
    if (message.body?.type !== 'intake-wake') { message.ack(); continue; }
    const nowMs = Date.now(), now = Math.floor(nowMs / 1000);
    const interval = Math.random() < 0.5 ? 1 : 2;
    const job = await claimIntakeJob(env.DB, now, interval, 120, 3, nowMs);
    if (!job) {
      const pending = await env.DB.prepare(`SELECT id FROM intake_jobs WHERE status IN ('queued','waiting')
        AND next_attempt_at <= ? AND attempt_count < 3 LIMIT 1`).bind(now).first();
      if (pending) await env.INTAKE_QUEUE.send({type:'intake-wake'}, {delaySeconds: 2});
      message.ack(); continue;
    }
    // Wake another consumer without waiting for this job's Gemini request.
    try { await env.INTAKE_QUEUE.send({type:'intake-wake'}, {delaySeconds: interval}); }
    catch { console.error('Could not schedule the next intake wake; completion or the scheduled trigger will retry.'); }
    await runIntakeJob(env, job);
    // Completion can free capacity before the next delayed wake.
    await env.INTAKE_QUEUE.send({type:'intake-wake'});
    message.ack();
  }
}

async function handleScheduled(env) {
  settings(env);
  const now = Math.floor(Date.now() / 1000);
  await failExpiredIntakeLeases(env.DB, now);
  await expireIntakeDrafts(env.DB, now);
  await collectIntakeObjects(env.DB, intakeStorage(env), now);
  await collectIntakeMedia(env, now);
  await dispatchIntakeOutbox(env.DB, env.INTAKE_QUEUE, now);
  const pending = await env.DB.prepare(`SELECT id FROM intake_jobs WHERE status IN ('queued','waiting')
    AND next_attempt_at <= ? OR status = 'running' AND lease_expires_at <= ? LIMIT 1`).bind(now, now).first();
  if (pending) await env.INTAKE_QUEUE.send({type:'intake-wake'});
}

export default {
  async queue(batch, env) { await handleQueue(batch, env); },
  async scheduled(_event, env) { await handleScheduled(env); }
};
