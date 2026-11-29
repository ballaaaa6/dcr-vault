import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync, readdirSync} from 'node:fs';
import {onRequestPost} from '../api/certificate-reports.js';
import {onRequestGet, onRequestPost as notificationPost} from '../api/notifications.js';
import {tokenHash} from './sessions.js';

test('reports require sign-in, reach only the card owner, and survive card deletion without linking to a replacement', async () => {
  const sql = new DatabaseSync(':memory:');
  for (const file of readdirSync(new URL('../../migrations/', import.meta.url)).filter(name => name.endsWith('.sql')).sort()) sql.exec(readFileSync(new URL(`../../migrations/${file}`, import.meta.url), 'utf8'));
  for (const id of ['owner', 'reporter', 'other']) {
    sql.prepare('INSERT INTO users(id,google_sub,email,created_at,updated_at) VALUES(?,?,?,?,?)').run(id,id,id,0,0);
    sql.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(await tokenHash(id),id,Math.floor(Date.now()/1000)+1000,0);
  }
  sql.prepare('INSERT INTO cards(id,user_id,name,cert_number,created_at,updated_at) VALUES(?,?,?,?,?,?)').run('card','owner','Test','00000001',0,0);
  const DB = {prepare: query => ({bind: (...values) => ({first: async () => sql.prepare(query).get(...values) || null, all: async () => ({results: sql.prepare(query).all(...values)}), run: async () => sql.prepare(query).run(...values), query, values})}), batch: async statements => { sql.exec('BEGIN'); try { for (const s of statements) sql.prepare(s.query).run(...s.values); sql.exec('COMMIT'); } catch (e) { sql.exec('ROLLBACK'); throw e; } }};
  const req = (user, body, path = 'certificate-reports') => new Request(`https://vault.test/api/${path}`, {method: body ? 'POST' : 'GET', headers: {'Content-Type':'application/json', Cookie: user ? `dcr_session=${user}` : '', Origin:'https://vault.test'}, ...(body ? {body: JSON.stringify(body)} : {})});
  const body = {cert:'1', details:'Incorrect number'};
  assert.equal((await onRequestPost({request:req('',body),env:{DB}})).status,401);
  assert.equal((await onRequestPost({request:req('owner',body),env:{DB}})).status,400);
  assert.equal((await onRequestPost({request:req('reporter',body),env:{DB}})).status,200);
  assert.equal((await onRequestPost({request:req('reporter',body),env:{DB}})).status,200);
  const inbox = async user => (await (await onRequestGet({request:req(user,null,'notifications'),env:{DB}})).json()).notifications;
  assert.equal((await inbox('other')).length,0);
  const [report] = await inbox('owner');
  assert.equal(report.details,body.details); assert.equal(report.card_exists,1);
  await notificationPost({request:req('other',{action:'read-one',id:report.id},'notifications'),env:{DB}});
  assert.equal((await inbox('owner'))[0].read_at,null);
  await notificationPost({request:req('owner',{action:'read-one',id:report.id},'notifications'),env:{DB}});
  assert.ok((await inbox('owner'))[0].read_at);
  sql.prepare('DELETE FROM cards WHERE id = ?').run('card');
  sql.prepare('INSERT INTO cards(id,user_id,name,cert_number,created_at,updated_at) VALUES(?,?,?,?,?,?)').run('new','owner','Replacement','00000001',0,0);
  assert.equal((await inbox('owner'))[0].card_exists,0);
  await notificationPost({request:req('owner',{action:'delete-all'},'notifications'),env:{DB}});
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM certificate_reports').get().n,0);
  sql.close();
});
