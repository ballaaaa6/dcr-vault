import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {enqueueIntakeGroup} from './intake-enqueue.js';
import {claimIntakeJob} from './intake-scheduler.js';
import {runIntakeJob} from './intake-job-runner.js';
import {digestImage} from './intake-images.js';

const empty = {game:'', language:'', set_name:'', release_year:'', has_first_edition:false, card_number:'', name:'', rarity:'', category:'', color_element:[], subtype_detail:'', inferred_fields:[]};
async function setup(pair = false) {
  const sql = new DatabaseSync(':memory:');
  for (const name of ['0001_users_sessions_cards','0015_gemini_usage','0031_intake_batches','0032_intake_dispatch_milliseconds','0033_intake_key_cooldowns','0005_identification_logs','0040_intake_reading_events']) sql.exec(readFileSync(new URL(`../../migrations/${name}.sql`, import.meta.url), 'utf8'));
  const now = Math.floor(Date.now()/1000);
  sql.exec("INSERT INTO users(id,google_sub,email,created_at,updated_at) VALUES ('a','a','a',0,0)");
  sql.prepare('INSERT INTO intake_batches(id,user_id,created_at,updated_at,expires_at) VALUES (?,?,?,?,?)').run('batch','a',now,now,now+1000);
  sql.prepare('INSERT INTO intake_items(id,batch_id,user_id,position,created_at,updated_at,image_version) VALUES (?,?,?,?,?,?,?)').run('one','batch','a',0,now,now,1);
  sql.exec("INSERT INTO intake_images(item_id,user_id,side,object_key,content_type,byte_size,sha256,version,created_at) VALUES ('one','a','front','key','image/jpeg',3,'x',1,1)");
  if (pair) {
    sql.prepare('INSERT INTO intake_items(id,batch_id,user_id,position,created_at,updated_at,image_version) VALUES (?,?,?,?,?,?,?)').run('two','batch','a',1,now,now,1);
    sql.exec("INSERT INTO intake_images(item_id,user_id,side,object_key,content_type,byte_size,sha256,version,created_at) VALUES ('two','a','front','key2','image/jpeg',3,'x',1,1)");
  }
  sql.prepare('UPDATE intake_images SET sha256 = ?').run(await digestImage(new Uint8Array([1,2,3])));
  const db = {prepare: query => ({first: async () => sql.prepare(query).get() || null, bind: (...values) => ({
    first: async () => sql.prepare(query).get(...values) || null,
    all: async () => ({results:sql.prepare(query).all(...values)}),
    run: async () => /RETURNING/.test(query) ? {results:sql.prepare(query).all(...values)} : {meta:{changes:Number(sql.prepare(query).run(...values).changes)}}
  })}), batch: async statements => {sql.exec('BEGIN'); try {const results=[]; for (const statement of statements) results.push(await statement.run()); sql.exec('COMMIT'); return results;} catch (cause) {sql.exec('ROLLBACK'); throw cause;}}};
  const jobId = await enqueueIntakeGroup(db,'a','batch',pair ? [{id:'one',byteSize:3},{id:'two',byteSize:3}] : [{id:'one',byteSize:3}],now);
  const job = await claimIntakeJob(db,now,1);
  assert.equal(job.id,jobId);
  const env = {DB:db, GEMINI_API_KEY:'test-key', INTAKE_IMAGES:{get:async () => ({arrayBuffer:async () => new Uint8Array([1,2,3]).buffer})}};
  return {sql,db,env,job,now};
}

test('applies a reading over a user edit made while Gemini is running', async () => {
  const {sql,env,job} = await setup(), original = globalThis.fetch;
  globalThis.fetch = async () => {
    sql.prepare('UPDATE intake_items SET draft_json = ?, field_versions_json = ?, version = 1 WHERE id = ?').run('{"name":"User name"}','{"name":1}','one');
    return Response.json({cards:[{...empty,card_id:'one',name:'AI name',set_name:'Set',release_year:'2020'}]});
  };
  try {
    assert.equal(await runIntakeJob(env,job),'done');
    const row = sql.prepare('SELECT draft_json, reading_status FROM intake_items WHERE id = ?').get('one');
    assert.equal(JSON.parse(row.draft_json).name,'AI name');
    const entry = JSON.parse(sql.prepare('SELECT reading_json FROM identification_logs').get().reading_json);
    assert.equal(entry.raw.name,'AI name'); assert.equal(entry.before.name,'User name');
    assert.equal(entry.after.name,'AI name'); assert.ok(entry.applied.includes('name'));
    const version = sql.prepare('SELECT field_versions_json, reading_json FROM intake_items WHERE id = ?').get('one');
    assert.equal(JSON.parse(version.field_versions_json).name, undefined);
    assert.ok(JSON.parse(version.reading_json).applied.includes('name'));
    assert.equal(JSON.parse(row.draft_json).setName,'Set');
    assert.equal(row.reading_status,'review');
    assert.equal(sql.prepare('SELECT status FROM intake_jobs WHERE id = ?').get(job.id).status,'done');
  } finally {globalThis.fetch = original; sql.close();}
});

test('ambiguous pair becomes two separately scheduled jobs', async () => {
  const {sql,env,job} = await setup(true), original = globalThis.fetch; let calls = 0;
  globalThis.fetch = async () => {calls++; return Response.json({cards:[{...empty,card_id:'one'},{...empty,card_id:'one'}]});};
  try {
    assert.equal(await runIntakeJob(env,job),'split');
    assert.equal(calls,1);
    assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM intake_jobs WHERE status = 'queued'").get().n,2);
    assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM intake_items WHERE reading_status = 'queued'").get().n,2);
    assert.equal(sql.prepare('SELECT status FROM intake_jobs WHERE id = ?').get(job.id).status,'done');
    assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM intake_outbox').get().n,3);
  } finally {globalThis.fetch = original; sql.close();}
});

test('ambiguous five-card response creates five single-card jobs', async () => {
  const {sql,env,job,now} = await setup(true), original = globalThis.fetch;
  const digest = await digestImage(new Uint8Array([1,2,3]));
  for (let index = 2; index < 5; index++) {
    const id = `card${index}`;
    sql.prepare(`INSERT INTO intake_items(id,batch_id,user_id,position,created_at,updated_at,image_version,queue_token,reading_status)
      VALUES (?, 'batch', 'a', ?, ?, ?, 1, ?, 'reading')`).run(id,index,now,now,job.id);
    sql.prepare(`INSERT INTO intake_images(item_id,user_id,side,object_key,content_type,byte_size,sha256,version,created_at)
      VALUES (?, 'a', 'front', ?, 'image/jpeg', 3, ?, 1, ?)`).run(id,id,digest,now);
    sql.prepare(`INSERT INTO intake_job_items(job_id,item_id,user_id,image_version,field_versions_json) VALUES (?, ?, 'a', 1, '{}')`).run(job.id,id);
  }
  globalThis.fetch = async () => Response.json({cards:[]});
  try {
    assert.equal(await runIntakeJob(env,job), 'split');
    assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM intake_jobs WHERE status = 'queued'").get().n, 5);
    assert.equal(sql.prepare("SELECT COUNT(DISTINCT queue_token) AS n FROM intake_items WHERE reading_status = 'queued'").get().n, 5);
  } finally {globalThis.fetch = original; sql.close();}
});

test('discards a result when the front image changes during reading', async () => {
  const {sql,env,job} = await setup(), original = globalThis.fetch;
  globalThis.fetch = async () => {
    sql.exec("UPDATE intake_items SET image_version = 2, reading_status = 'idle' WHERE id = 'one'");
    return Response.json({cards:[{...empty,card_id:'one',name:'Old image'}]});
  };
  try {
    assert.equal(await runIntakeJob(env,job),'done');
    const row = sql.prepare('SELECT draft_json,reading_status FROM intake_items WHERE id = ?').get('one');
    assert.deepEqual(JSON.parse(row.draft_json),{}); assert.equal(row.reading_status,'idle');
  } finally {globalThis.fetch = original; sql.close();}
});

test('does not apply a result after the user stops reading', async () => {
  const {sql,env,job} = await setup(), original = globalThis.fetch;
  globalThis.fetch = async () => {
    sql.exec("UPDATE intake_items SET queue_token = NULL, reading_status = 'idle' WHERE id = 'one'");
    return Response.json({cards:[{...empty,card_id:'one',name:'Cancelled'}]});
  };
  try {
    assert.equal(await runIntakeJob(env,job),'done');
    const row = sql.prepare('SELECT draft_json,reading_status FROM intake_items WHERE id = ?').get('one');
    assert.deepEqual(JSON.parse(row.draft_json),{}); assert.equal(row.reading_status,'idle');
  } finally {globalThis.fetch = original; sql.close();}
});

test('quota delays the job instead of immediately retrying', async () => {
  const {sql,env,job,now} = await setup(), original = globalThis.fetch; let calls = 0;
  globalThis.fetch = async () => {calls++; return Response.json({error:{status:'RESOURCE_EXHAUSTED'}},{status:429});};
  try {
    assert.equal(await runIntakeJob(env,job),'failed'); assert.equal(calls,1);
    const row = sql.prepare('SELECT status,next_attempt_at,error_code FROM intake_jobs WHERE id = ?').get(job.id);
    assert.equal(row.status,'waiting'); assert.equal(row.error_code,'quota'); assert.ok(row.next_attempt_at >= now+300);
    assert.equal(sql.prepare('SELECT reading_status FROM intake_items WHERE id = ?').get('one').reading_status,'queued');
  } finally {globalThis.fetch = original; sql.close();}
});

test('switches keys after quota and completes the same job', async () => {
  const {sql,env,job} = await setup(), original = globalThis.fetch, keys = [];
  env.GEMINI_API_KEY = ''; env.GEMINI_API_KEYS = 'first-key\nsecond-key';
  globalThis.fetch = async (_url, init) => {
    keys.push(init.headers['x-goog-api-key']);
    if (keys.length === 1) return Response.json({error:{status:'RESOURCE_EXHAUSTED'}},{status:429});
    return Response.json({cards:[{...empty,card_id:'one',game:'Pokemon',language:'English',name:'Card',set_name:'Set',release_year:'2020',card_number:'1',rarity:'R'}]});
  };
  let signals = 0;
  try {
    assert.equal(await runIntakeJob(env,job,async () => {signals++;}),'done');
    assert.deepEqual(keys,['first-key','second-key']); assert.equal(signals,1);
    assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM intake_key_cooldowns').get().n,1);
    assert.equal(sql.prepare('SELECT status FROM intake_jobs WHERE id = ?').get(job.id).status,'done');
    assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM gemini_attempts').get().n,2);
  } finally {globalThis.fetch = original; sql.close();}
});

test('tries each available key once before waiting for quota', async () => {
  const {sql,env,job,now} = await setup(), original = globalThis.fetch, keys = [];
  env.GEMINI_API_KEY = ''; env.GEMINI_API_KEYS = 'first-key\nsecond-key';
  globalThis.fetch = async (_url, init) => {keys.push(init.headers['x-goog-api-key']); return Response.json({error:{status:'RESOURCE_EXHAUSTED'}},{status:429});};
  try {
    assert.equal(await runIntakeJob(env,job),'failed');
    assert.deepEqual(keys,['first-key','second-key']);
    assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM intake_key_cooldowns').get().n,2);
    const row = sql.prepare('SELECT status,next_attempt_at FROM intake_jobs WHERE id = ?').get(job.id);
    assert.equal(row.status,'waiting'); assert.ok(row.next_attempt_at >= now + 300);
  } finally {globalThis.fetch = original; sql.close();}
});

test('does not send corrupted image bytes to the provider', async () => {
  const {sql,env,job} = await setup(), original = globalThis.fetch; let calls = 0;
  env.INTAKE_IMAGES.get = async () => ({arrayBuffer:async () => new Uint8Array([3,2,1]).buffer});
  globalThis.fetch = async () => {calls++; throw new Error('Unexpected network call');};
  try {
    assert.equal(await runIntakeJob(env,job),'empty'); assert.equal(calls,0);
    const row = sql.prepare('SELECT reading_status,error_code FROM intake_items WHERE id = ?').get('one');
    assert.equal(row.reading_status,'failed'); assert.equal(row.error_code,'image_invalid');
  } finally {globalThis.fetch = original; sql.close();}
});

test('reads the valid card when its paired image is missing', async () => {
  const {sql,env,job} = await setup(true), original = globalThis.fetch;
  env.INTAKE_IMAGES.get = async key => key === 'key' ? null : {arrayBuffer:async () => new Uint8Array([1,2,3]).buffer};
  globalThis.fetch = async (_url,init) => {
    const parts = JSON.parse(init.body).contents[0].parts;
    const ids = parts.filter(part => part.text?.startsWith('Card ID: ')).map(part => part.text.slice(9));
    assert.deepEqual(ids,['two']); return Response.json({cards:[{...empty,card_id:'two',name:'Valid card'}]});
  };
  try {
    assert.equal(await runIntakeJob(env,job),'done');
    assert.equal(sql.prepare("SELECT error_code FROM intake_items WHERE id = 'one'").get().error_code,'image_missing');
    assert.equal(JSON.parse(sql.prepare("SELECT draft_json FROM intake_items WHERE id = 'two'").get().draft_json).name,'Valid card');
  } finally {globalThis.fetch = original; sql.close();}
});
