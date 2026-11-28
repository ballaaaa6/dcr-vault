import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync, readdirSync} from 'node:fs';
import {onRequestGet, onRequestPost} from '../api/notifications.js';
import {tokenHash} from './sessions.js';

test('notification inbox and bulk actions are private to the signed-in account', async () => {
  const sql = new DatabaseSync(':memory:');
  for (const file of readdirSync(new URL('../../migrations/', import.meta.url)).filter(name => name.endsWith('.sql')).sort()) sql.exec(readFileSync(new URL(`../../migrations/${file}`, import.meta.url), 'utf8'));
  for (const id of ['a', 'b']) {
    sql.prepare('INSERT INTO users(id,google_sub,email,created_at,updated_at) VALUES(?,?,?,?,?)').run(id, id, id, 0, 0);
    sql.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(await tokenHash(id), id, Math.floor(Date.now()/1000)+1000, 0);
    sql.prepare('INSERT INTO notifications(id,user_id,message,created_at) VALUES(?,?,?,?)').run(id, id, `Message ${id}`, 1);
  }
  const DB = {prepare: query => ({bind: (...values) => ({first: async () => sql.prepare(query).get(...values) || null, all: async () => ({results: sql.prepare(query).all(...values)}), run: async () => sql.prepare(query).run(...values)})})};
  const req = (user, action, origin = 'https://vault.test') => new Request('https://vault.test/api/notifications', {method: action ? 'POST' : 'GET', headers: {Cookie: `dcr_session=${user}`, Origin: origin}, ...(action ? {body: JSON.stringify({action})} : {})});
  assert.deepEqual((await (await onRequestGet({request: req('a'), env:{DB}})).json()).notifications.map(item => item.message), ['Message a']);
  assert.equal((await onRequestPost({request:req('a', 'delete-all', 'https://elsewhere.test'),env:{DB}})).status, 403);
  assert.equal((await onRequestPost({request:req('a', 'read-all'),env:{DB}})).status, 200);
  assert.ok(sql.prepare('SELECT read_at FROM notifications WHERE id = ?').get('a').read_at);
  assert.equal(sql.prepare('SELECT read_at FROM notifications WHERE id = ?').get('b').read_at, null);
  await onRequestPost({request:req('a', 'delete-all'),env:{DB}});
  assert.deepEqual(sql.prepare('SELECT id FROM notifications').all().map(row => row.id), ['b']);
  sql.close();
});
