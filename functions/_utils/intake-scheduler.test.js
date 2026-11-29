import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {claimIntakeJob} from './intake-scheduler.js';

function setup() {
  const sql = new DatabaseSync(':memory:');
  for (const name of ['0001_users_sessions_cards','0031_intake_batches','0032_intake_dispatch_milliseconds']) sql.exec(readFileSync(new URL(`../../migrations/${name}.sql`, import.meta.url), 'utf8'));
  sql.exec("INSERT INTO users(id,google_sub,email,created_at,updated_at) VALUES ('a','a','a',0,0),('b','b','b',0,0)");
  sql.exec("INSERT INTO intake_jobs(id,user_id,status,next_attempt_at,model,contract_version,created_at,updated_at) VALUES ('a1','a','queued',1,'m','1',1,1),('a2','a','queued',1,'m','1',2,1),('b1','b','queued',1,'m','1',3,1)");
  const db = {prepare: query => ({bind: (...values) => ({run: async () => {
    const statement = sql.prepare(query);
    return /RETURNING/.test(query) ? {results:statement.all(...values)} : {meta:{changes:Number(statement.run(...values).changes)}};
  }})}), batch: async statements => {sql.exec('BEGIN'); try {const results=[]; for (const statement of statements) results.push(await statement.run()); sql.exec('COMMIT'); return results;} catch (cause) {sql.exec('ROLLBACK'); throw cause;}}};
  return {sql,db};
}

test('leases only one job, enforces interval and rotates owners', async () => {
  const {sql,db} = setup();
  const a = await claimIntakeJob(db,10,5); assert.equal(a.id,'a1');
  assert.equal(await claimIntakeJob(db,11,5),null);
  sql.exec("UPDATE intake_jobs SET status = 'done' WHERE id = 'a1'");
  assert.equal(await claimIntakeJob(db,14,5),null);
  const b = await claimIntakeJob(db,15,5); assert.equal(b.id,'b1');
  sql.exec("UPDATE intake_jobs SET status = 'done' WHERE id = 'b1'");
  assert.equal((await claimIntakeJob(db,20,5)).id,'a2');
  sql.close();
});

test('reclaims expired lease and refuses invalid scheduler configuration', async () => {
  const {sql,db} = setup();
  assert.equal((await claimIntakeJob(db,10,5)).id,'a1');
  sql.exec("UPDATE intake_jobs SET status = 'cancelled' WHERE id IN ('a2','b1')");
  const retry = await claimIntakeJob(db,130,5);
  assert.equal(retry.id,'a1');
  assert.equal(sql.prepare("SELECT attempt_count FROM intake_jobs WHERE id = 'a1'").get().attempt_count,2);
  assert.equal(await claimIntakeJob(db,131,0),null);
  await assert.rejects(claimIntakeJob(db,131,-1));
  sql.close();
});

test('allows staggered parallel jobs up to the configured limit', async () => {
  const {sql,db} = setup();
  assert.equal((await claimIntakeJob(db,10,1,120,2,10500)).id,'a1');
  assert.equal(await claimIntakeJob(db,11,1,120,2,11499),null);
  assert.equal((await claimIntakeJob(db,11,2,120,2,11500)).id,'b1');
  assert.equal(await claimIntakeJob(db,14,1,120,2,14000),null);
  sql.exec("UPDATE intake_jobs SET status = 'done' WHERE id = 'a1'");
  assert.equal((await claimIntakeJob(db,14,1,120,2,14000)).id,'a2');
  sql.close();
});

test('chooses jobs by card position when timestamps tie, not by random job ID', async () => {
  const {sql,db} = setup();
  sql.exec("DELETE FROM intake_jobs; INSERT INTO intake_batches(id,user_id,created_at,updated_at,expires_at) VALUES ('batch','a',1,1,9999)");
  sql.exec("INSERT INTO intake_items(id,batch_id,user_id,position,created_at,updated_at) VALUES ('first','batch','a',0,1,1),('second','batch','a',2,1,1)");
  sql.exec("INSERT INTO intake_jobs(id,user_id,status,next_attempt_at,model,contract_version,created_at,updated_at) VALUES ('z','a','queued',1,'m','1',1,1),('a','a','queued',1,'m','1',1,1)");
  sql.exec("INSERT INTO intake_job_items(job_id,item_id,user_id,image_version,field_versions_json) VALUES ('z','first','a',0,'{}'),('a','second','a',0,'{}')");
  assert.equal((await claimIntakeJob(db,10,0,120,2)).id,'z');
  assert.equal((await claimIntakeJob(db,10,0,120,2)).id,'a');
  sql.close();
});
