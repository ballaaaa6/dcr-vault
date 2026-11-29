import {runIntakeJob} from '../../functions/_utils/intake-job-runner.js';

async function markSignal(env, job, state) {
  const result = await env.DB.prepare(`UPDATE intake_dispatch_signals SET state = ?, updated_at = ?
    WHERE job_id = ? AND lease_token = ? AND state = 'waiting'`)
    .bind(state, Math.floor(Date.now() / 1000), job.id, job.token).run();
  if (state === 'started' && !result.meta?.changes) throw new Error('Intake dispatch is no longer active');
}

export async function executeIntake(env, job) {
  try {
    return await runIntakeJob(env, job, () => markSignal(env, job, 'started'));
  } finally {
    await markSignal(env, job, 'skipped');
    await env.INTAKE_QUEUE.send({type:'intake-wake'});
  }
}
