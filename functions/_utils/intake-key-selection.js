import {keyIdentifier, reserveKey} from './gemini-usage.js';
import {readingError} from './gemini-card-reader.js';

// Keys represent separate quota projects; persist only their one-way identifiers.
export async function selectIntakeKey(env, keys, now = Math.floor(Date.now() / 1000)) {
  const start = env.DB ? await reserveKey(env.DB, keys.length) : 0;
  for (let index = 0; index < keys.length; index++) {
    const slot = (start + index) % keys.length;
    const keyId = await keyIdentifier(keys[slot]);
    const blocked = env.DB && await env.DB.prepare('SELECT retry_after FROM intake_key_cooldowns WHERE key_id = ? AND retry_after > ?')
      .bind(keyId, now).first();
    if (!blocked) return {slot, keyId};
  }
  throw readingError('quota', 429);
}
