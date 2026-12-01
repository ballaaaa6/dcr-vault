import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {tokenHash} from './sessions.js';
import {onRequestPost as createBatch, onRequestGet as listBatches} from '../api/intake/batches.js';
import {onRequestGet as getBatch} from '../api/intake/batches/[id].js';
import {onRequestPost as createItem} from '../api/intake/batches/[id]/items.js';
import {onRequestPatch as patchItem, onRequestDelete as deleteItem} from '../api/intake/items/[id].js';
import {onRequestPost as completeBatch} from '../api/intake/batches/[id]/complete.js';
import {onRequestGet as getReadingLogs} from '../api/intake/reading-logs.js';
import {onRequestPost as cancelReading} from '../api/intake/batches/[id]/cancel-reading.js';

async function setup() {
  const sql = new DatabaseSync(':memory:');
  for (const name of ['0001_users_sessions_cards','0011_profile_details','0012_collector_profile','0014_profile_full_photo','0031_intake_batches','0005_identification_logs','0040_intake_reading_events']) {
    sql.exec(readFileSync(new URL(`../../migrations/${name}.sql`, import.meta.url), 'utf8'));
  }
  for (const user of ['a','b']) {
    sql.prepare('INSERT INTO users(id,google_sub,email,created_at,updated_at) VALUES (?,?,?,?,?)').run(user,user,user,0,0);
    sql.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES (?,?,?,?)').run(await tokenHash(user),user,Math.floor(Date.now()/1000)+1000,0);
  }
  const DB = {prepare: query => ({bind: (...values) => ({
    first: async () => sql.prepare(query).get(...values) || null,
    all: async () => ({results: sql.prepare(query).all(...values)}),
    run: async () => ({success: true, meta: {changes: Number(sql.prepare(query).run(...values).changes)}})
  })})};
  const call = (handler, user, method, body, params = {}, origin = 'https://vault.test') => handler({
    request: new Request('https://vault.test/api/intake', {method, headers: {Cookie: `dcr_session=${user}`, Origin: origin, 'Content-Type': 'application/json'}, ...(body !== undefined ? {body: JSON.stringify(body)} : {})}), env: {DB}, params
  });
  return {sql, call};
}

test('drafts are owner scoped, versioned and preserve user field versions', async () => {
  const {sql, call} = await setup();
  const batch = (await (await call(createBatch, 'a', 'POST')).json()).batch;
  const params = {id: batch.id};
  assert.equal((await call(getBatch, 'b', 'GET', undefined, params)).status, 404);
  assert.equal((await call(createItem, 'b', 'POST', undefined, params)).status, 404);
  const item = (await (await call(createItem, 'a', 'POST', undefined, params)).json()).item;
  const itemParams = {id: item.id};
  assert.equal((await call(patchItem, 'b', 'PATCH', {version:0, fields:{name:'Stolen'}}, itemParams)).status, 404);
  assert.equal((await call(patchItem, 'a', 'PATCH', {version:0, fields:{name:'Pikachu', certNumber:'7'}}, itemParams, 'https://evil.test')).status, 403);
  assert.equal((await call(patchItem, 'a', 'PATCH', {version:0, fields:{name:'Pikachu', certNumber:'7'}}, itemParams)).status, 200);
  assert.equal((await call(patchItem, 'a', 'PATCH', {version:0, fields:{name:'Stale'}}, itemParams)).status, 409);
  assert.equal((await call(patchItem, 'a', 'PATCH', {version:1, fields:{name:''}}, itemParams)).status, 200);
  const record = sql.prepare('SELECT draft_json,field_versions_json FROM intake_items WHERE id = ?').get(item.id);
  assert.deepEqual(JSON.parse(record.draft_json), {name:'',certNumber:'7'});
  assert.deepEqual(JSON.parse(record.field_versions_json), {name:2,certNumber:1});
  assert.equal((await call(patchItem, 'a', 'PATCH', {version:2, fields:{status:'saved'}}, itemParams)).status, 400);
  assert.equal((await (await call(getBatch, 'a', 'GET', undefined, params)).json()).items[0].version, 2);
  assert.equal((await call(deleteItem, 'a', 'DELETE', undefined, itemParams)).status, 200);
  assert.equal((await (await call(getBatch, 'a', 'GET', undefined, params)).json()).items.length, 0);
  assert.equal((await (await call(listBatches, 'b', 'GET')).json()).batches.length, 0);
  sql.close();
});

test('allows more than fifty cards and five active batches', async () => {
  const {sql, call} = await setup();
  const batch = (await (await call(createBatch, 'a', 'POST')).json()).batch;
  for (let index = 0; index < 50; index++) assert.equal((await call(createItem, 'a', 'POST', undefined, {id:batch.id})).status, 201);
  assert.equal((await call(createItem, 'a', 'POST', undefined, {id:batch.id})).status, 201);
  for (let index = 0; index < 4; index++) assert.equal((await call(createBatch, 'a', 'POST')).status, 201);
  assert.equal((await call(createBatch, 'a', 'POST')).status, 201);
  sql.close();
});

test('a batch can only be completed by its owner after unsaved drafts are removed', async () => {
  const {sql, call} = await setup();
  const batch = (await (await call(createBatch,'a','POST')).json()).batch;
  const item = (await (await call(createItem,'a','POST',undefined,{id:batch.id})).json()).item;
  assert.equal((await call(completeBatch,'b','POST',undefined,{id:batch.id})).status,404);
  assert.equal((await call(completeBatch,'a','POST',undefined,{id:batch.id})).status,409);
  await call(deleteItem,'a','DELETE',undefined,{id:item.id});
  assert.equal((await call(completeBatch,'a','POST',undefined,{id:batch.id})).status,200);
  assert.equal((await (await call(listBatches,'a','GET')).json()).batches.length,0);
  sql.close();
});

test('cancelling reading invalidates queued and running items for the owner only', async () => {
  const {sql,call} = await setup();
  const batch = (await (await call(createBatch,'a','POST')).json()).batch;
  const item = (await (await call(createItem,'a','POST',undefined,{id:batch.id})).json()).item;
  sql.prepare("UPDATE intake_items SET reading_status = 'reading', queue_token = 'job' WHERE id = ?").run(item.id);
  assert.equal((await call(cancelReading,'b','POST',undefined,{id:batch.id})).status,404);
  const response = await call(cancelReading,'a','POST',undefined,{id:batch.id});
  assert.equal((await response.json()).cancelled,1);
  const row = sql.prepare('SELECT reading_status, queue_token FROM intake_items WHERE id = ?').get(item.id);
  assert.equal(row.reading_status,'idle'); assert.equal(row.queue_token,null);
  sql.close();
});

test('changing game clears classification from the previous game', async () => {
  const {sql,call} = await setup();
  const batch = (await (await call(createBatch,'a','POST')).json()).batch;
  const item = (await (await call(createItem,'a','POST',undefined,{id:batch.id})).json()).item;
  await call(patchItem,'a','PATCH',{version:0,fields:{game:'Pokemon',category:'Pokemon',colorElements:['Red'],subtypeDetail:'Basic'}},{id:item.id});
  const response = await call(patchItem,'a','PATCH',{version:1,fields:{game:'One Piece'}},{id:item.id});
  const updated = (await response.json()).item.draft;
  assert.equal(updated.game,'One Piece'); assert.equal(updated.category,'');
  assert.deepEqual(updated.colorElements,[]); assert.equal(updated.subtypeDetail,'');
  sql.close();
});

test('draft responses no longer attribute user-edited fields to an AI inference', async () => {
  const {sql,call} = await setup();
  const batch = (await (await call(createBatch,'a','POST')).json()).batch;
  const item = (await (await call(createItem,'a','POST',undefined,{id:batch.id})).json()).item;
  sql.prepare('UPDATE intake_items SET reading_json = ?, field_versions_json = ? WHERE id = ?')
    .run('{"fields":{"inferredFields":["rarity"]},"applied":["rarity","name"]}', '{"rarity":1}', item.id);
  const data = (await (await call(getBatch,'a','GET',undefined,{id:batch.id})).json()).items[0];
  assert.deepEqual(data.reading.fields.inferredFields,[]);
  assert.deepEqual(data.reading.applied,['name']);
  sql.close();
});


test('reading edits are recorded against the owner and omit certificate details', async () => {
  const {sql, call} = await setup();
  const batch = (await (await call(createBatch, 'a', 'POST')).json()).batch;
  const item = (await (await call(createItem, 'a', 'POST', undefined, {id:batch.id})).json()).item;
  const now = Math.floor(Date.now()/1000), logId = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
  sql.prepare('INSERT INTO identification_logs(request_id,user_id,created_at,expires_at,model,outcome) VALUES (?,?,?,?,?,?)')
    .run(logId,'a',now,now+1000,'model','success');
  sql.prepare('UPDATE intake_items SET reading_json = ? WHERE id = ?').run(JSON.stringify({logId}), item.id);
  assert.equal((await call(patchItem, 'a', 'PATCH', {version:0,fields:{game:'Riftbound',certNumber:'123'}}, {id:item.id})).status,200);
  const event = sql.prepare('SELECT * FROM intake_reading_events WHERE request_id = ?').get(logId);
  assert.equal(event.user_id,'a'); assert.equal(event.item_id,item.id);
  assert.deepEqual(JSON.parse(event.event_json), {type:'edit',fields:{game:'Riftbound'}});
  sql.close();
});


test('batch reading history is owner scoped and expires independently of the draft', async () => {
  const {sql,call} = await setup();
  const batch = (await (await call(createBatch, 'a', 'POST')).json()).batch;
  const item = (await (await call(createItem, 'a', 'POST', undefined, {id:batch.id})).json()).item;
  const now = Math.floor(Date.now()/1000);
  for (const [id, expiry] of [['live',now+1000],['old',now-1]]) {
    sql.prepare('INSERT INTO identification_logs(request_id,user_id,created_at,expires_at,model,outcome,reading_json) VALUES (?,?,?,?,?,?,?)')
      .run(id,'a',now,expiry,'model','success',JSON.stringify({type:'batch',itemId:item.id,raw:{game:'Riftbound'}}));
  }
  const context = user => ({request:new Request(`https://vault.test/api/intake/reading-logs?itemId=${item.id}`, {headers:{Cookie:`dcr_session=${user}`}}),
    env:{DB:{prepare:query => ({bind:(...values) => ({first:async () => sql.prepare(query).get(...values) || null,all:async () => ({results:sql.prepare(query).all(...values)})})})}}});
  const own = await (await getReadingLogs(context('a'))).json();
  assert.equal(own.logs.length,1); assert.equal(own.logs[0].request_id,'live');
  assert.deepEqual((await (await getReadingLogs(context('b'))).json()).logs, []);
  await call(deleteItem,'a','DELETE',undefined,{id:item.id});
  assert.equal((await (await getReadingLogs(context('a'))).json()).logs.length,1);
  sql.close();
});
