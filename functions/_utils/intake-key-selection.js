import {keyIdentifier, reserveKey} from './gemini-usage.js';
import {readingError} from './gemini-card-reader.js';

// Keys represent separate quota projects; persist only their one-way identifiers.
export async function selectIntakeKey(env, keys, now = Math.floor(Date.now() / 1000), excluded = new Set()) {
  const start = env.DB ? await reserveKey(env.DB, keys.length) : 0;
  for (let index = 0; index < keys.length; index++) {
    const slot = (start + index) % keys.length;
    if (excluded.has(slot)) continue;
    const keyId = await keyIdentifier(keys[slot]);
    const blocked = env.DB && await env.DB.prepare('SELECT retry_after FROM intake_key_cooldowns WHERE key_id = ? AND retry_after > ?')
      .bind(keyId, now).first();
    if (!blocked) return {slot, keyId};
  }
  throw readingError('quota', 429);
}

export async function coolDownIntakeKey(db, keyId, now = Math.floor(Date.now() / 1000)) {
  if (!db) return;
  await db.prepare(`INSERT INTO intake_key_cooldowns(key_id, retry_after) VALUES (?, ?)
    ON CONFLICT(key_id) DO UPDATE SET retry_after = MAX(retry_after, excluded.retry_after)`)
    .bind(keyId, now + 300).run();
}
