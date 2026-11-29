import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';

function database() {
  const db = new DatabaseSync(':memory:');
  for (const file of ['0001_users_sessions_cards.sql', '0031_intake_batches.sql']) {
    db.exec(readFileSync(new URL(`../../migrations/${file}`, import.meta.url), 'utf8'));
  }
  db.exec("INSERT INTO users (id, google_sub, email, created_at, updated_at) VALUES ('a','ga','a@example.test',1,1),('b','gb','b@example.test',1,1)");
  db.exec("INSERT INTO intake_batches (id,user_id,created_at,updated_at,expires_at) VALUES ('batch','a',1,1,2)");
  return db;
}

test('intake item and image records cannot claim another owner', () => {
  const db = database();
  assert.throws(() => db.exec("INSERT INTO intake_items (id,batch_id,user_id,position,created_at,updated_at) VALUES ('wrong','batch','b',0,1,1)"));
  db.exec("INSERT INTO intake_items (id,batch_id,user_id,position,created_at,updated_at) VALUES ('item','batch','a',0,1,1)");
  assert.throws(() => db.exec("INSERT INTO intake_images (item_id,user_id,side,object_key,content_type,byte_size,sha256,version,created_at) VALUES ('item','b','front','key','image/jpeg',1,'digest',1,1)"));
  db.close();
});

test('jobs cannot associate an item belonging to another owner', () => {
  const db = database();
  db.exec("INSERT INTO intake_items (id,batch_id,user_id,position,created_at,updated_at) VALUES ('item','batch','a',0,1,1)");
  db.exec("INSERT INTO intake_jobs (id,user_id,status,next_attempt_at,model,contract_version,created_at,updated_at) VALUES ('job','b','queued',1,'model','1',1,1)");
  assert.throws(() => db.exec("INSERT INTO intake_job_items (job_id,item_id,user_id,image_version) VALUES ('job','item','b',1)"));
  db.close();
});
