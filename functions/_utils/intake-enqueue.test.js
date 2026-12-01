import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {BATCH_MAX_IMAGE_BYTES} from './gemini-batch-reader.js';
import {enqueueIntakeGroup, groupIntakeItems} from './intake-enqueue.js';

function setup() {
  const sql = new DatabaseSync(':memory:');
  for (const file of ['0001_users_sessions_cards', '0031_intake_batches']) sql.exec(readFileSync(new URL(`../../migrations/${file}.sql`, import.meta.url), 'utf8'));
  sql.exec("INSERT INTO users(id,google_sub,email,created_at,updated_at) VALUES ('a','a','a',0,0),('b','b','b',0,0)");
  sql.exec("INSERT INTO intake_batches(id,user_id,created_at,updated_at,expires_at) VALUES ('batch','a',1,1,9999)");
  sql.exec("INSERT INTO intake_items(id,batch_id,user_id,position,created_at,updated_at,field_versions_json) VALUES ('one','batch','a',0,1,1,'{\"name\":2}'),('two','batch','a',1,1,1,'{}')");
  sql.exec("INSERT INTO intake_images(item_id,user_id,side,object_key,content_type,byte_size,sha256,version,created_at) VALUES ('one','a','front','key1','image/jpeg',1,'x',1,1),('two','a','front','key2','image/jpeg',1,'x',1,1)");
  const db = {prepare: query => ({bind: (...values) => ({run: async () => ({meta:{changes:Number(sql.prepare(query).run(...values).changes)}})})}),
    batch: async statements => {sql.exec('BEGIN'); try {const results=[]; for (const statement of statements) results.push(await statement.run()); sql.exec('COMMIT'); return results;} catch (cause) {sql.exec('ROLLBACK'); throw cause;}}};
  return {sql,db};
}

test('groups pairs only when enabled and within payload budget', () => {
  const items = [{id:'one',byteSize:1},{id:'two',byteSize:1},{id:'three',byteSize:BATCH_MAX_IMAGE_BYTES}];
  assert.deepEqual(groupIntakeItems(items, true).map(group => group.length), [2,1]);
  assert.deepEqual(groupIntakeItems(items, false).map(group => group.length), [1,1,1]);
});

test('chooses a new target of two, three or four for each group', () => {
  const items = Array.from({length: 10}, (_, index) => ({id:String(index), byteSize:1}));
  const values = [0, 0.4, 0.9, 0];
  assert.deepEqual(groupIntakeItems(items, true, () => values.shift()).map(group => group.length), [2,3,4,1]);
});

test('respects the combined image budget even when a group must contain one card', () => {
  const items = [{byteSize:1},{byteSize:BATCH_MAX_IMAGE_BYTES},{byteSize:1},{byteSize:1}];
  assert.deepEqual(groupIntakeItems(items, true, () => 0.99).map(group => group.length), [1,1,2]);
});

test('atomically claims cards, snapshots versions and never queues the same cards twice', async () => {
  const {sql,db} = setup(), items = [{id:'one',byteSize:1},{id:'two',byteSize:1}];
  const job = await enqueueIntakeGroup(db,'a','batch',items,10);
  assert.ok(job);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM intake_jobs').get().n,1);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM intake_outbox').get().n,1);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM intake_job_items WHERE job_id = ?').get(job).n,2);
  assert.equal(sql.prepare("SELECT field_versions_json FROM intake_job_items WHERE item_id = 'one'").get().field_versions_json,'{"name":2}');
  assert.equal(await enqueueIntakeGroup(db,'a','batch',items,10),null);
  assert.equal(await enqueueIntakeGroup(db,'b','batch',items,10),null);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM intake_outbox').get().n,1);
  sql.close();
});

test('does not queue half a pair when one item is no longer eligible', async () => {
  const {sql,db} = setup();
  sql.exec("UPDATE intake_items SET deleted_at = 2 WHERE id = 'two'");
  assert.equal(await enqueueIntakeGroup(db,'a','batch',[{id:'one'},{id:'two'}],10),null);
  assert.equal(sql.prepare("SELECT reading_status FROM intake_items WHERE id = 'one'").get().reading_status,'idle');
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM intake_jobs').get().n,0);
  sql.close();
});

test('queues multiple cards without a daily allowance', async () => {
  const {sql,db} = setup();
  const job = await enqueueIntakeGroup(db,'a','batch',[{id:'one'},{id:'two'}],10);
  assert.ok(job);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM intake_job_items WHERE job_id = ?').get(job).n,2);
  sql.close();
});
