function limitError() {
  const cause = new Error('rate_wait'); cause.code = 'rate_wait'; cause.status = 429; return cause;
}

export async function acquireInteractiveLease(env, now = Math.floor(Date.now()/1000), userId = '') {
  if (env.INTAKE_MIN_INTERVAL_SECONDS === undefined) return null;
  const interval = Number(env.INTAKE_MIN_INTERVAL_SECONDS);
  const dailyLimit = Number(env.INTAKE_DAILY_CARDS_PER_USER);
  if (!env.DB || !userId || !Number.isInteger(interval) || interval < 1 || interval > 3600 || !Number.isSafeInteger(dailyLimit) || dailyLimit < 1 || dailyLimit > 10000) throw new Error('Invalid intake rate configuration');
  const token = crypto.randomUUID();
  const day = Math.floor(now / 86400);
  const claim = env.DB.prepare(`UPDATE intake_rate_state SET interactive_token = ?, interactive_expires_at = ?
    WHERE id = 1 AND COALESCE(interactive_expires_at, 0) <= ? AND next_allowed_at <= ? AND next_dispatch_ms <= ?
    AND NOT EXISTS (SELECT 1 FROM intake_jobs WHERE status = 'running' AND lease_expires_at > ?)
    AND COALESCE((SELECT cards FROM intake_daily_usage WHERE user_id = ? AND day = ?), 0) < ? RETURNING id`)
    .bind(token, now + 600, now, now, now * 1000, now, userId, day, dailyLimit);
  const budget = env.DB.prepare(`INSERT INTO intake_daily_usage(user_id, day, cards)
    SELECT ?, ?, 1 FROM intake_rate_state WHERE id = 1 AND interactive_token = ?
    ON CONFLICT(user_id, day) DO UPDATE SET cards = cards + 1`).bind(userId, day, token);
  const result = await env.DB.batch([claim, budget]);
  if (!result[0].results?.length) throw limitError();
  return {token, interval};
}

export async function reserveInteractiveAttempt(env, now = Math.floor(Date.now()/1000)) {
  const lease = env.__intakeInteractiveLease;
  if (!lease) return;
  const row = await env.DB.prepare(`UPDATE intake_rate_state SET next_allowed_at = ? WHERE id = 1
    AND interactive_token = ? AND interactive_expires_at > ? AND next_allowed_at <= ? RETURNING id`)
    .bind(now + lease.interval, lease.token, now, now).first();
  if (!row) throw limitError();
}

export async function releaseInteractiveLease(env, lease, quota, now = Math.floor(Date.now()/1000)) {
  if (!lease) return;
  await env.DB.prepare(`UPDATE intake_rate_state SET interactive_token = NULL, interactive_expires_at = NULL,
    next_allowed_at = CASE WHEN ? THEN MAX(next_allowed_at, ?) ELSE next_allowed_at END WHERE id = 1 AND interactive_token = ?`)
    .bind(quota ? 1 : 0, now + 300, lease.token).run();
}
