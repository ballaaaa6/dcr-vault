import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {collectIntakeObjects, expireIntakeDrafts} from './intake-cleanup.js';

function database() {
  const sql = new DatabaseSync(':memory:');
  for (const name of ['0001_users_sessions_cards', '0031_intake_batches']) sql.exec(readFileSync(new URL(`../../migrations/${name}.sql`, import.meta.url), 'utf8'));
  sql.exec("INSERT INTO users(id,google_sub,email,created_at,updated_at) VALUES ('a','a','a',0,0)");
  const db = {prepare: query => ({bind: (...values) => ({all: async () => ({results:sql.prepare(query).all(...values)}), run: async () => ({meta:{changes:Number(sql.prepare(query).run(...values).changes)}})})}),
    batch: async statements => {sql.exec('BEGIN'); try {const results=[]; for (const statement of statements) results.push(await statement.run()); sql.exec('COMMIT'); return results;} catch (cause) {sql.exec('ROLLBACK'); throw cause;}}};
  return {sql, db};
}

test('expires drafts and cleans unreferenced objects without deleting live images', async () => {
  const {sql, db} = database();
  sql.exec("INSERT INTO intake_batches(id,user_id,created_at,updated_at,expires_at) VALUES ('old','a',1,1,2),('live','a',1,1,100)");
  sql.exec("INSERT INTO intake_items(id,batch_id,user_id,position,created_at,updated_at) VALUES ('i1','old','a',0,1,1),('i2','live','a',0,1,1)");
  sql.exec("INSERT INTO intake_images(item_id,user_id,side,object_key,content_type,byte_size,sha256,version,created_at) VALUES ('i1','a','front','old-key','image/jpeg',1,'x',1,1),('i2','a','front','live-key','image/jpeg',1,'x',1,1)");
  sql.exec("INSERT INTO intake_object_cleanup(object_key,user_id,byte_size,not_before,created_at) VALUES ('old-key','a',1,1,1),('live-key','a',1,1,1),('orphan','a',1,1,1),('later','a',1,99,1)");
  const deleted = [], bucket = {delete: async key => {if (key === 'orphan') throw new Error('unavailable'); deleted.push(key);}};
  await expireIntakeDrafts(db, 10);
  assert.deepEqual(await collectIntakeObjects(db, bucket, 10), {removed:1,failed:1});
  assert.deepEqual(deleted, ['old-key']);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM intake_images').get().n, 1);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM intake_object_cleanup').get().n, 3);
  sql.close();
});
