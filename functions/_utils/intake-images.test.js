import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {tokenHash} from './sessions.js';
import {onRequestDelete, onRequestGet, onRequestPut} from '../api/intake/items/[id]/images/[side].js';

async function setup() {
  const sql = new DatabaseSync(':memory:');
  for (const file of ['0001_users_sessions_cards','0011_profile_details','0012_collector_profile','0014_profile_full_photo','0031_intake_batches']) {
    sql.exec(readFileSync(new URL(`../../migrations/${file}.sql`, import.meta.url), 'utf8'));
  }
  for (const user of ['a', 'b']) {
    sql.prepare('INSERT INTO users(id,google_sub,email,created_at,updated_at) VALUES (?,?,?,?,?)').run(user,user,user,0,0);
    sql.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES (?,?,?,?)').run(await tokenHash(user),user,Math.floor(Date.now()/1000)+1000,0);
  }
  sql.exec("INSERT INTO intake_batches(id,user_id,created_at,updated_at,expires_at) VALUES ('batch','a',1,1,9999999999)");
  sql.exec("INSERT INTO intake_items(id,batch_id,user_id,position,created_at,updated_at,reading_status) VALUES ('item','batch','a',0,1,1,'reading')");
  const DB = {prepare: query => ({bind: (...values) => ({
    first: async () => sql.prepare(query).get(...values) || null,
    run: async () => ({meta:{changes:Number(sql.prepare(query).run(...values).changes)}})
  })}), batch: async statements => {sql.exec('BEGIN'); try {const results=[]; for (const statement of statements) results.push(await statement.run()); sql.exec('COMMIT'); return results;} catch (cause) {sql.exec('ROLLBACK'); throw cause;}}};
  const objects = new Map();
  const INTAKE_IMAGES = {put: async (key, bytes) => objects.set(key, bytes), get: async key => objects.has(key) ? {body:objects.get(key)} : null};
  const env = {DB, INTAKE_IMAGES, INTAKE_DRAFT_MEGABYTES_PER_USER:'10'};
  const call = (handler, user, method, body, version = '0', side = 'front') => handler({request: new Request('https://vault.test/api/intake', {
    method, headers: {Cookie:`dcr_session=${user}`, Origin:'https://vault.test', 'Content-Type':'image/jpeg', 'X-Intake-Version':version}, ...(body ? {body} : {})
  }), env, params:{id:'item',side}});
  return {sql, objects, call};
}

test('draft image storage is private, versioned and invalidates old reading', async () => {
  const {sql, objects, call} = await setup(), jpeg = new Uint8Array([255,216,255,1,2]);
  assert.equal((await call(onRequestPut,'b','PUT',jpeg)).status, 404);
  assert.equal((await call(onRequestPut,'a','PUT',new Uint8Array([1,2]))).status, 400);
  assert.equal((await call(onRequestPut,'a','PUT',jpeg)).status, 200);
  assert.equal((await call(onRequestPut,'a','PUT',jpeg)).status, 409);
  assert.equal((await call(onRequestGet,'b','GET')).status, 404);
  const response = await call(onRequestGet,'a','GET');
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
  assert.deepEqual(new Uint8Array(await response.arrayBuffer()), jpeg);
  const item = sql.prepare('SELECT version,image_version,reading_status FROM intake_items WHERE id = ?').get('item');
  assert.equal(item.version, 1); assert.equal(item.image_version, 1); assert.equal(item.reading_status, 'idle');
  assert.equal((await call(onRequestPut,'a','PUT',jpeg,'1')).status, 200);
  assert.equal(objects.size, 2);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM intake_object_cleanup').get().n, 2);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM intake_images').get().n, 1);
  sql.close();
});

test('rejects new uploads when tracked pending and stored images fill the account budget', async () => {
  const {sql, objects, call} = await setup();
  sql.prepare('INSERT INTO intake_object_cleanup(object_key,user_id,byte_size,not_before,created_at) VALUES (?,?,?,?,?)')
    .run('reserved','a',10 * 1024 * 1024,9999999999,1);
  const response = await call(onRequestPut,'a','PUT',new Uint8Array([255,216,255]));
  assert.equal(response.status,429);
  assert.equal((await response.json()).code,'draft_storage_full');
  assert.equal(objects.size,0);
  sql.close();
});

test('requires version rather than silently accepting a missing version', async () => {
  const {sql, call} = await setup();
  assert.equal((await call(onRequestPut,'a','PUT',new Uint8Array([255,216,255]),'')).status, 400);
  sql.close();
});

test('replacing a front image clears old AI values but preserves user edits', async () => {
  const {sql, call} = await setup();
  sql.prepare('UPDATE intake_items SET draft_json = ?, reading_json = ?, field_versions_json = ? WHERE id = ?')
    .run('{"name":"AI name","setName":"User set","year":"2020"}', '{"applied":["name","setName","year"]}', '{"setName":2}', 'item');
  const response = await call(onRequestPut,'a','PUT',new Uint8Array([255,216,255]),'0');
  assert.equal(response.status,200);
  const result = await response.json();
  assert.deepEqual(result.item.draft,{setName:'User set'});
  sql.close();
});

test('removing a photo is owner-scoped and invalidates only the front reading', async () => {
  const {sql,call} = await setup(), jpeg = new Uint8Array([255,216,255]);
  assert.equal((await call(onRequestPut,'a','PUT',jpeg)).status,200);
  assert.equal((await call(onRequestDelete,'b','DELETE',undefined,'1')).status,404);
  assert.equal((await call(onRequestDelete,'a','DELETE',undefined,'0')).status,409);
  sql.prepare('UPDATE intake_items SET draft_json = ?, reading_json = ? WHERE id = ?').run('{"name":"AI name"}','{"applied":["name"]}','item');
  const result = await call(onRequestDelete,'a','DELETE',undefined,'1');
  assert.equal(result.status,200);
  const item = (await result.json()).item;
  assert.equal(item.imageVersion,2); assert.deepEqual(item.draft,{});
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM intake_images').get().n,0);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM intake_object_cleanup').get().n,1);
  sql.close();
});
