import {error, json, readJson, sameOrigin} from '../_utils/http.js';
import {currentUser, tokenHash} from '../_utils/sessions.js';
import {vaultCapacity, vaultOwner} from '../_utils/vault-capacity.js';

const now = () => Math.floor(Date.now() / 1000);
const codeText = value => typeof value === 'string' ? value.trim().toUpperCase() : '';
const live = 'disabled = 0 AND (expires_at IS NULL OR expires_at > ?)';

async function authorized(request, env, admin = false) {
  if (!sameOrigin(request)) return {response: error('Invalid request origin.', 403)};
  const session = await currentUser(request, env);
  if (!session.response && admin && !vaultOwner(session.user)) return {response: error('Access denied.', 403)};
  return session;
}

export async function onRequestGet({request, env}) {
  const session = await authorized(request, env, true);
  if (session.response) return session.response;
  const {results} = await env.DB.prepare(`SELECT c.id, c.label, c.code_text AS code, CASE WHEN c.unlimited_cards = 1 THEN NULL ELSE c.bonus END AS bonus, CASE WHEN c.unlimited_uses = 1 THEN NULL ELSE c.max_uses END AS maxUses, c.disabled, c.expires_at AS expiresAt,
    (SELECT count(*) FROM vault_code_uses WHERE code_id = c.id) AS used FROM vault_codes c WHERE c.deleted = 0 ORDER BY c.created_at DESC`).all();
  const id = new URL(request.url).searchParams.get('id');
  if (!id) return json({codes: results});
  const history = await env.DB.prepare(`SELECT u.email, x.used_at AS usedAt FROM vault_code_uses x
    LEFT JOIN users u ON u.id = x.user_id WHERE x.code_id = ? ORDER BY x.used_at DESC`).bind(id).all();
  return json({history: history.results});
}

function generateCode() {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let suffix = '';
  while (suffix.length < 7) {
    for (const byte of crypto.getRandomValues(new Uint8Array(10))) {
      if (byte < 252 && suffix.length < 7) suffix += alphabet[byte % alphabet.length];
    }
  }
  return `DCR${suffix}`;
}

async function createCode(db, body) {
  const {bonus, maxUses, expiresAt} = body;
  const label = typeof body.label === 'string' ? body.label.trim() : '';
  if (!label || label.length > 100 || !(bonus === null || Number.isSafeInteger(bonus) && bonus > 0 && bonus <= 1000000) ||
    !(maxUses === null || Number.isSafeInteger(maxUses) && maxUses > 0 && maxUses <= 1000000) ||
    !(expiresAt === null || Number.isSafeInteger(expiresAt) && expiresAt > now())) return error('Check the code settings.');
  for (let attempt = 0; attempt < 5; attempt++) {
    const id = crypto.randomUUID(), code = generateCode();
    const result = await db.prepare('INSERT OR IGNORE INTO vault_codes(id,digest,label,bonus,max_uses,expires_at,created_at,unlimited_cards,unlimited_uses,code_text) VALUES (?,?,?,?,?,?,?,?,?,?)')
      .bind(id, await tokenHash(code), label, bonus ?? 1, maxUses ?? 1, expiresAt, now(), Number(bonus === null), Number(maxUses === null), code).run();
    if (result.meta?.changes) return json({id, code}, 201);
  }
  return error('Could not create a unique code. Try again.', 503);
}

async function redeem(db, userId, body) {
  const code = codeText(body.code);
  if (!/^(?:DCR[A-Z0-9]{7}|DCR-[A-F0-9]{20})$/.test(code)) return error('This code is unavailable.');
  const digest = await tokenHash(code);
  const lookup = `FROM vault_codes c WHERE digest = ? AND ${live}
    AND (c.unlimited_uses = 1 OR (SELECT count(*) FROM vault_code_uses WHERE code_id = c.id) < c.max_uses)
    AND NOT EXISTS (SELECT 1 FROM vault_code_uses WHERE code_id = c.id AND user_id = ?)`;
  if (body.action === 'preview') {
    const row = await db.prepare(`SELECT CASE WHEN c.unlimited_cards = 1 THEN NULL ELSE c.bonus END AS bonus ${lookup}`).bind(digest, now(), userId).first();
    return row ? json(row) : error('This code is unavailable or already redeemed.', 409);
  }
  const result = await db.prepare(`INSERT INTO vault_code_uses(code_id,user_id,used_at) SELECT c.id,?,? ${lookup}`)
    .bind(userId, now(), digest, now(), userId).run();
  if (!result.meta?.changes) return error('This code is unavailable or already redeemed.', 409);
  return json(await vaultCapacity(db, userId));
}

export async function onRequestPost({request, env}) {
  const body = await readJson(request);
  const action = body?.action;
  if (!['create', 'disable', 'delete', 'preview', 'redeem'].includes(action)) return error('Unknown code action.');
  const session = await authorized(request, env, ['create', 'disable', 'delete'].includes(action));
  if (session.response) return session.response;
  if (action === 'create') return createCode(env.DB, body);
  if (action === 'disable') {
    if (typeof body.id !== 'string') return error('Invalid code ID.');
    await env.DB.prepare('UPDATE vault_codes SET disabled = 1 WHERE id = ?').bind(body.id).run();
    return json({ok: true});
  }
  if (action === 'delete') {
    if (typeof body.id !== 'string') return error('Invalid code ID.');
    const result = await env.DB.prepare('UPDATE vault_codes SET deleted = 1 WHERE id = ? AND disabled = 1 AND deleted = 0').bind(body.id).run();
    return result.meta?.changes ? json({ok: true}) : error('Closed code not found.', 404);
  }
  return redeem(env.DB, session.user.id, body);
}
