import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {readdirSync, readFileSync} from 'node:fs';
import {tokenHash} from './sessions.js';
import {onRequestPost} from '../api/intake/items/[id]/save.js';
import {draftCard} from './intake-save.js';

async function setup() {
  const sql = new DatabaseSync(':memory:');
  const directory = new URL('../../migrations/', import.meta.url);
  for (const name of readdirSync(directory).filter(name => name.endsWith('.sql')).sort()) sql.exec(readFileSync(new URL(name, directory), 'utf8'));
  const now = Math.floor(Date.now()/1000);
  for (const user of ['a','b']) {
    sql.prepare('INSERT INTO users(id,google_sub,email,created_at,updated_at) VALUES (?,?,?,?,?)').run(user,user,user,now,now);
    sql.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES (?,?,?,?)').run(await tokenHash(user),user,now+1000,now);
  }
  sql.prepare('INSERT INTO intake_batches(id,user_id,created_at,updated_at,expires_at) VALUES (?,?,?,?,?)').run('batch','a',now,now,now+1000);
  const draft = {game:'Pokemon',language:'English',year:'2020',setName:'Set',cardNumber:'1',name:'Card',rarity:'Rare',gradeLabel:'NM',certNumber:'12'};
  const id = crypto.randomUUID();
  sql.prepare('INSERT INTO intake_items(id,batch_id,user_id,position,created_at,updated_at,draft_json) VALUES (?,?,?,?,?,?,?)').run(id,'batch','a',0,now,now,JSON.stringify(draft));
  const DB = {prepare: query => ({bind: (...values) => ({first: async () => sql.prepare(query).get(...values) || null,
    all: async () => ({results:sql.prepare(query).all(...values)}), run: async () => ({success:true,meta:{changes:Number(sql.prepare(query).run(...values).changes)}})})}),
    batch: async statements => {sql.exec('BEGIN'); try {const results=[]; for (const statement of statements) results.push(await statement.run()); sql.exec('COMMIT'); return results;} catch (cause) {sql.exec('ROLLBACK'); throw cause;}}};
  const call = (user, version = 0) => onRequestPost({request:new Request('https://vault.test/api/intake/save', {method:'POST', headers:{Cookie:`dcr_session=${user}`, Origin:'https://vault.test','Content-Type':'application/json'},body:JSON.stringify({version})}),env:{DB},params:{id}});
  return {sql,id,call,now};
}

function addFrontImage(sql, id) {
  sql.prepare('INSERT INTO intake_images(item_id,user_id,side,object_key,content_type,byte_size,sha256,version,created_at) VALUES (?,?,?,?,?,?,?,?,?)')
    .run(id,'a','front','missing','image/jpeg',3,'digest',1,1);
}

test('requires a front image before creating a vault card', async () => {
  const {sql,id,call} = await setup();
  assert.equal((await call('b')).status,404);
  const response = await call('a');
  assert.equal(response.status,400);
  assert.equal((await response.json()).code,'front_image_required');
  assert.equal(sql.prepare('SELECT save_status FROM intake_items WHERE id = ?').get(id).save_status,'draft');
  assert.equal(sql.prepare('SELECT count(*) AS n FROM cards').get().n,0);
  sql.close();
});

test('reports cert collisions without creating a partial card', async () => {
  const {sql,id,call,now} = await setup();
  addFrontImage(sql, id);
  sql.prepare('INSERT INTO cards(id,user_id,name,cert_number,created_at,updated_at) VALUES (?,?,?,?,?,?)').run(crypto.randomUUID(),'b','Other','00000012',now,now);
  const response = await call('a'); assert.equal(response.status,409);
  assert.equal((await response.json()).code,'cert_conflict');
  assert.equal(sql.prepare('SELECT save_status FROM intake_items WHERE id = ?').get(id).save_status,'draft');
  assert.equal(sql.prepare('SELECT count(*) AS n FROM cards').get().n,1);
  sql.close();
});

test('keeps a saved card retryable when a draft image is unavailable', async () => {
  const {sql,id,call} = await setup();
  addFrontImage(sql, id);
  const first = await call('a');
  assert.deepEqual(await first.json(), {cardId:id,status:'images_pending',failedImages:['front']});
  assert.equal(sql.prepare('SELECT count(*) AS n FROM cards').get().n,1);
  sql.prepare('INSERT INTO card_images(card_id,user_id,side,object_key,content_type,byte_size,sha256,updated_at) VALUES (?,?,?,?,?,?,?,?)')
    .run(id,'a','front','saved-image','image/jpeg',3,'digest',1);
  const retry = await call('a');
  assert.deepEqual(await retry.json(), {cardId:id,status:'saved'});
  assert.deepEqual(await (await call('a')).json(), {cardId:id,status:'saved'});
  assert.equal(sql.prepare('SELECT cert_number FROM cards WHERE id = ?').get(id).cert_number,'00000012');
  assert.equal(sql.prepare('SELECT count(*) AS n FROM cards').get().n,1);
  sql.prepare('DELETE FROM cards WHERE id = ?').run(id);
  assert.equal((await call('a')).status,410);
  sql.close();
});

test('removes inferred provenance when the user has edited that field', () => {
  const draft = {game:'Pokemon',language:'English',year:'2020',setName:'Set',cardNumber:'1',name:'Card',rarity:'Rare',gradeLabel:'NM',certNumber:'12'};
  const item = {draft_json:JSON.stringify(draft),field_versions_json:'{"rarity":2}',reading_json:'{"fields":{"inferredFields":["rarity"]},"applied":["rarity"]}'};
  const card = draftCard(item);
  assert.deepEqual(card.inferredFields,[]);
  assert.equal(card.fieldProvenance.rarity,'user');
});
