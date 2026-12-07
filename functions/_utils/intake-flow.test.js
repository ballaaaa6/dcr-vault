import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {readdirSync, readFileSync} from 'node:fs';
import {tokenHash} from './sessions.js';
import {digestImage} from './intake-images.js';
import {claimIntakeJob} from './intake-scheduler.js';
import {runIntakeJob} from './intake-job-runner.js';
import {onRequestPost as createBatch} from '../api/intake/batches.js';
import {onRequestGet as getBatch} from '../api/intake/batches/[id].js';
import {onRequestPost as createItem} from '../api/intake/batches/[id]/items.js';
import {onRequestPost as identify} from '../api/intake/batches/[id]/identify.js';
import {onRequestPut as putImage} from '../api/intake/items/[id]/images/[side].js';
import {onRequestPatch as patchItem} from '../api/intake/items/[id].js';
import {onRequestPost as save} from '../api/intake/items/[id]/save.js';
import {onRequestPut as vaultPut, onRequestDelete as vaultDelete} from '../api/cards/[id]/images/[side].js';
import {collectIntakeMedia} from './intake-media-cleanup.js';
import {onRequestPost as authorizeMedia} from '../api/media/authorize.js';
import {intakeStorage} from './intake-oracle-storage.js';
import {dispatchIntake} from '../../workers/intake/dispatch.js';
import {executeIntake} from '../../workers/intake/execution.js';

async function fixture() {
  const sql = new DatabaseSync(':memory:'), directory = new URL('../../migrations/', import.meta.url);
  for (const name of readdirSync(directory).filter(name => name.endsWith('.sql')).sort()) sql.exec(readFileSync(new URL(name,directory),'utf8'));
  const now = Math.floor(Date.now()/1000), user = crypto.randomUUID();
  sql.prepare('INSERT INTO users(id,google_sub,email,created_at,updated_at) VALUES (?,?,?,?,?)').run(user,'sub','user@example.test',now,now);
  sql.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES (?,?,?,?)').run(await tokenHash('session'),user,now+1000,now);
  const DB = {prepare: query => ({first: async () => sql.prepare(query).get() || null, bind: (...values) => ({
    first: async () => sql.prepare(query).get(...values) || null, all: async () => ({results:sql.prepare(query).all(...values)}),
    run: async () => /RETURNING/.test(query) ? {results:sql.prepare(query).all(...values)} : {success:true,meta:{changes:Number(sql.prepare(query).run(...values).changes)}}
  })}), batch: async statements => {sql.exec('BEGIN'); try {const results=[]; for (const statement of statements) results.push(await statement.run()); sql.exec('COMMIT'); return results;} catch (cause) {sql.exec('ROLLBACK'); throw cause;}}};
  const objects = new Map(), messages = [];
  const INTAKE_IMAGES = {put: async (key, bytes) => objects.set(key,bytes.slice()), get: async key => objects.has(key) ? {body:objects.get(key),arrayBuffer:async () => objects.get(key).slice().buffer} : null};
  const env = {DB,INTAKE_IMAGES,INTAKE_QUEUE:{send:async message => messages.push(message)},INTAKE_PAIR_READINGS:'true',INTAKE_DAILY_CARDS_PER_USER:'100',INTAKE_DRAFT_MEGABYTES_PER_USER:'10',GEMINI_API_KEY:'test-key',ORCL_MEDIA_ORIGIN:'https://media.example.test'};
  const call = (handler, method, params = {}, body, headers = {}) => handler({env,params,request:new Request('https://vault.test/api/intake', {
    method, headers:{Cookie:'dcr_session=session', Origin:'https://vault.test', ...headers}, ...(body !== undefined ? {body} : {})
  })});
  return {sql,env,call,user,messages,now};
}

const reading = (id,name) => ({card_id:id, game:'Pokemon',language:'English',set_name:'Base Set',release_year:'1999',has_first_edition:false,
  card_number:'1/102',name,rarity:'R',category:'Pokemon',color_element:[],subtype_detail:'',inferred_fields:[]});

test('a rejected workflow launch releases the card with a visible failure', async () => {
  const {sql,env,call} = await fixture();
  try {
    const batch = (await (await call(createBatch,'POST')).json()).batch;
    const item = (await (await call(createItem,'POST',{id:batch.id})).json()).item;
    await call(putImage,'PUT',{id:item.id,side:'front'},new Uint8Array([255,216,255,1]),
      {'Content-Type':'image/jpeg','X-Intake-Version':'0'});
    await call(identify,'POST',{id:batch.id},JSON.stringify({itemIds:[item.id]}),{'Content-Type':'application/json'});
    await dispatchIntake(env, {launch:async () => {throw new Error('unavailable');}});
    const row = sql.prepare('SELECT reading_status, error_code FROM intake_items WHERE id = ?').get(item.id);
    assert.equal(row.reading_status, 'failed');
    assert.equal(row.error_code, 'workflow_start_failed');
  } finally {sql.close();}
});

test('a workflow that never signals start releases its card instead of blocking the queue', async () => {
  const {sql,env,call} = await fixture();
  try {
    const batch = (await (await call(createBatch,'POST')).json()).batch;
    const item = (await (await call(createItem,'POST',{id:batch.id})).json()).item;
    await call(putImage,'PUT',{id:item.id,side:'front'},new Uint8Array([255,216,255,1]),
      {'Content-Type':'image/jpeg','X-Intake-Version':'0'});
    await call(identify,'POST',{id:batch.id},JSON.stringify({itemIds:[item.id]}),{'Content-Type':'application/json'});
    await dispatchIntake(env, {launch:async () => {}, wait:async () => {}});
    const row = sql.prepare('SELECT reading_status, error_code FROM intake_items WHERE id = ?').get(item.id);
    assert.equal(row.reading_status, 'failed');
    assert.equal(row.error_code, 'workflow_start_failed');
    assert.equal(sql.prepare('SELECT state FROM intake_dispatch_signals').get().state, 'skipped');
  } finally {sql.close();}
});

test('dispatches ordered groups before any Gemini request completes', async () => {
  const {sql,env,call} = await fixture(), original = globalThis.fetch, ids = [], starts = [], completions = [], executions = [];
  globalThis.fetch = async (_url, init) => {
    const parts = JSON.parse(init.body).contents[0].parts;
    const pair = parts.filter(part => part.text?.startsWith('Card ID: ')).map(part => part.text.slice(9));
    starts.push(pair);
    return new Promise(resolve => completions.push(() => resolve(Response.json({cards:pair.map(id => reading(id,'Card'))}))));
  };
  try {
    const batch = (await (await call(createBatch,'POST')).json()).batch;
    for (let index = 0; index < 16; index++) {
      const item = (await (await call(createItem,'POST',{id:batch.id})).json()).item; ids.push(item.id);
      assert.equal((await call(putImage,'PUT',{id:item.id,side:'front'},new Uint8Array([255,216,255,index]),
        {'Content-Type':'image/jpeg','X-Intake-Version':'0'})).status,200);
    }
    assert.equal((await call(identify,'POST',{id:batch.id},JSON.stringify({itemIds:ids}),{'Content-Type':'application/json'})).status,202);
    await dispatchIntake(env, {launch:async job => {executions.push(executeIntake(env,job));},
      wait:ms => new Promise(resolve => setTimeout(resolve,ms < 1000 ? 1 : 5)), random:() => 0});
    assert.deepEqual(starts.flat(), ids);
    assert.ok(starts.every(group => group.length >= 2 && group.length <= 4) ||
      starts.slice(0, -1).every(group => group.length >= 2 && group.length <= 4) && starts.at(-1).length === 1);
    assert.equal(completions.length, starts.length);
    completions.forEach(finish => finish());
    assert.ok((await Promise.all(executions)).every(result => result === 'done'));
  } finally { completions.forEach(finish => finish()); await Promise.allSettled(executions); globalThis.fetch = original; sql.close(); }
});

test('Oracle draft storage uses scoped single-use grants for put, get and delete', async () => {
  const {sql,env,user} = await fixture(), original = globalThis.fetch, item = crypto.randomUUID();
  const key = `${user}/${item}/front-${crypto.randomUUID()}.jpg`, contents = new Uint8Array([255,216,255,1]);
  delete env.INTAKE_IMAGES; let stored = null, calls = 0;
  globalThis.fetch = async (_url,init) => {
    const operation = init.headers['X-DCR-Operation'];
    const body = {token:init.headers['X-DCR-Capability'],cardId:item,side:'front',operation,contentType:'image/jpeg'};
    const request = () => new Request('https://vault.test/api/media/authorize',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    const grant = await authorizeMedia({env,request:request()}); assert.equal(grant.status,200);
    assert.equal((await authorizeMedia({env,request:request()})).status,403);
    assert.equal((await grant.json()).objectKey,key); calls++;
    if (operation === 'put') {stored = init.body.slice(); return Response.json({objectKey:key,contentType:'image/jpeg',byteSize:stored.length,sha256:await digestImage(stored)});}
    if (operation === 'delete') {stored = null; return Response.json({ok:true});}
    return stored ? new Response(stored) : new Response('',{status:404});
  };
  try {
    const storage = intakeStorage(env); await storage.put(key,contents);
    assert.deepEqual(new Uint8Array(await (await storage.get(key)).arrayBuffer()),contents);
    await storage.delete(key); assert.equal(await storage.get(key),null); assert.equal(calls,4);
    await assert.rejects(storage.get('../bad'),/Invalid draft image key/);
  } finally {globalThis.fetch = original; sql.close();}
});

test('cleanup preserves referenced images and retries orphan deletion after the account disappears', async () => {
  const {sql,env,user} = await fixture(), original = globalThis.fetch, card = crypto.randomUUID();
  const now = Math.floor(Date.now()/1000), live = `${user}/${card}/front-${crypto.randomUUID()}.jpg`, orphan = `${user}/${card}/back-${crypto.randomUUID()}.jpg`;
  sql.prepare('INSERT INTO cards(id,user_id,name,cert_number,created_at,updated_at) VALUES (?,?,?,?,?,?)').run(card,user,'Test','00000001',now,now);
  sql.prepare('INSERT INTO card_images(card_id,user_id,side,object_key,content_type,byte_size,sha256,updated_at) VALUES (?,?,?,?,?,?,?,?)').run(card,user,'front',live,'image/jpeg',3,'digest',now);
  for (const [key,side] of [[live,'front'],[orphan,'back']]) sql.prepare('INSERT INTO intake_media_cleanup VALUES (?,?,?,?,?,?,?)').run(key,user,card,side,'image/jpeg',now-1,now+10000);
  let attempts = 0, deleted = [];
  globalThis.fetch = async (_url,init) => {
    attempts++; if (attempts === 1) return new Response('',{status:503});
    const grant = await authorizeMedia({env,request:new Request('https://vault.test/api/media/authorize',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:init.headers['X-DCR-Capability'],cardId:card,side:init.headers['X-DCR-Side'],operation:'delete',contentType:'image/jpeg'})})});
    assert.equal(grant.status,200); deleted.push((await grant.json()).objectKey); return Response.json({ok:true});
  };
  try {
    assert.deepEqual(await collectIntakeMedia(env,now),{removed:1,failed:1});
    assert.deepEqual(deleted,[]);
    sql.prepare('DELETE FROM users WHERE id = ?').run(user);
    assert.deepEqual(await collectIntakeMedia(env,now+60),{removed:1,failed:0});
    assert.deepEqual(deleted,[orphan]);
    assert.equal(sql.prepare('SELECT count(*) AS n FROM intake_media_cleanup').get().n,2);
  } finally {globalThis.fetch = original; sql.close();}
});

test('two draft photos travel through the real API, queue, reader and vault save', async () => {
  const {sql,env,call,user,messages,now} = await fixture(), original = globalThis.fetch;
  let aiCalls = 0, imageCalls = 0;
  globalThis.fetch = async (url, init) => {
    if (String(url).includes('generativelanguage.googleapis.com')) {
      aiCalls++; const payload = JSON.parse(init.body);
      const ids = payload.contents[0].parts.filter(part => part.text?.startsWith('Card ID: ')).map(part => part.text.slice(9));
      return Response.json({cards:[reading(ids[1],'Second'), reading(ids[0],'First')]});
    }
    if (String(url).startsWith('https://media.example.test/')) {
      imageCalls++; const card = init.headers['X-DCR-Card'], side = init.headers['X-DCR-Side'], bytes = new Uint8Array(init.body);
      const capability = sql.prepare('SELECT object_key FROM image_capabilities WHERE token_hash = ?').get(await tokenHash(init.headers['X-DCR-Capability']));
      return Response.json({objectKey:capability.object_key,contentType:'image/jpeg',byteSize:bytes.length,sha256:await digestImage(bytes)});
    }
    throw new Error('Unexpected network call');
  };
  try {
    const batch = (await (await call(createBatch,'POST')).json()).batch;
    const ids = [];
    for (let index = 0; index < 2; index++) {
      const item = (await (await call(createItem,'POST',{id:batch.id})).json()).item; ids.push(item.id);
      const upload = await call(putImage,'PUT',{id:item.id,side:'front'},new Uint8Array([255,216,255,index]),{'Content-Type':'image/jpeg','X-Intake-Version':'0'});
      assert.equal(upload.status,200);
    }
    const queued = await call(identify,'POST',{id:batch.id},JSON.stringify({itemIds:ids}),{'Content-Type':'application/json'});
    assert.equal(queued.status,202); assert.deepEqual((await queued.json()).queued,ids); assert.ok(messages.length);
    const job = await claimIntakeJob(env.DB,now,1); assert.ok(job);
    assert.equal(await runIntakeJob(env,job),'done'); assert.equal(aiCalls,1);
    let items = (await (await call(getBatch,'GET',{id:batch.id})).json()).items;
    assert.deepEqual(items.map(item => item.draft.name),['First','Second']);
    for (let index = 0; index < items.length; index++) {
      const item = items[index], fields = {gradeLabel:'NM',certNumber:String(index+1)};
      const patched = await call(patchItem,'PATCH',{id:item.id},JSON.stringify({version:item.version,fields}),{'Content-Type':'application/json'});
      assert.equal(patched.status,200);
      const updated = (await patched.json()).item;
      const saved = await call(save,'POST',{id:item.id},JSON.stringify({version:updated.version}),{'Content-Type':'application/json'});
      assert.equal(saved.status,200); assert.equal((await saved.json()).status,'saved');
    }
    assert.equal(imageCalls,2);
    assert.equal(sql.prepare('SELECT count(*) AS n FROM cards').get().n,2);
    assert.equal(sql.prepare('SELECT count(*) AS n FROM card_images').get().n,2);
  } finally {globalThis.fetch = original; sql.close();}
});

test('late image transfers cannot overwrite a retry or a later Vault change', async () => {
  const {sql,call} = await fixture(), original = globalThis.fetch;
  const jpeg = new Uint8Array([255,216,255,1]);
  let started, resume, calls = 0;
  const firstStarted = new Promise(resolve => {started = resolve;});
  const firstMayFinish = new Promise(resolve => {resume = resolve;});
  globalThis.fetch = async (_url, init) => {
    const key = sql.prepare('SELECT object_key FROM image_capabilities WHERE token_hash = ?').get(await tokenHash(init.headers['X-DCR-Capability'])).object_key;
    if (++calls === 1) {started(); await firstMayFinish;}
    return Response.json({objectKey:key,contentType:'image/jpeg',byteSize:jpeg.length,sha256:await digestImage(jpeg)});
  };
  try {
    const batch = (await (await call(createBatch,'POST')).json()).batch;
    const item = (await (await call(createItem,'POST',{id:batch.id})).json()).item;
    await call(putImage,'PUT',{id:item.id,side:'front'},jpeg,{'Content-Type':'image/jpeg','X-Intake-Version':'0'});
    const fields = {game:'Pokemon',language:'English',year:'2020',setName:'Set',cardNumber:'1',name:'Card',rarity:'Rare',gradeLabel:'NM',certNumber:'7'};
    const updated = (await (await call(patchItem,'PATCH',{id:item.id},JSON.stringify({version:1,fields}),{'Content-Type':'application/json'})).json()).item;
    const requestBody = JSON.stringify({version:updated.version}), headers = {'Content-Type':'application/json'};
    const slow = call(save,'POST',{id:item.id},requestBody,headers); await firstStarted;
    assert.equal((await call(save,'POST',{id:item.id},requestBody,headers)).status,409);
    assert.equal((await call(vaultPut,'PUT',{id:item.id,side:'front'},jpeg,{'Content-Type':'image/jpeg'})).status,409);
    assert.equal((await call(vaultDelete,'DELETE',{id:item.id,side:'front'})).status,409);
    sql.prepare('UPDATE intake_items SET save_lease_expires_at = 0 WHERE id = ?').run(item.id);
    assert.equal((await (await call(save,'POST',{id:item.id},requestBody,headers)).json()).status,'saved');
    const chosen = sql.prepare('SELECT object_key FROM card_images WHERE card_id = ?').get(item.id).object_key;
    resume(); assert.equal((await slow).status,409);
    assert.equal(sql.prepare('SELECT object_key FROM card_images WHERE card_id = ?').get(item.id).object_key,chosen);
    assert.equal(sql.prepare('SELECT count(*) AS n FROM intake_media_cleanup').get().n,2);
    assert.equal(calls,2);
  } finally {resume?.(); globalThis.fetch = original; sql.close();}
});
