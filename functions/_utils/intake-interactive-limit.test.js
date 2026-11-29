import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {acquireInteractiveLease, releaseInteractiveLease, reserveInteractiveAttempt} from './intake-interactive-limit.js';
import {claimIntakeJob} from './intake-scheduler.js';

function setup() {
  const sql = new DatabaseSync(':memory:');
  for (const name of ['0001_users_sessions_cards','0031_intake_batches','0032_intake_dispatch_milliseconds']) sql.exec(readFileSync(new URL(`../../migrations/${name}.sql`, import.meta.url), 'utf8'));
  sql.exec("INSERT INTO users(id,google_sub,email,created_at,updated_at) VALUES ('a','a','a',0,0)");
  sql.exec("INSERT INTO intake_jobs(id,user_id,status,next_attempt_at,model,contract_version,created_at,updated_at) VALUES ('job','a','queued',1,'m','1',1,1)");
  const db = {prepare: query => ({bind: (...values) => ({first: async () => sql.prepare(query).get(...values) || null,
    run: async () => /RETURNING/.test(query) ? {results:sql.prepare(query).all(...values)} : {meta:{changes:Number(sql.prepare(query).run(...values).changes)}}})}),
    batch: async statements => {sql.exec('BEGIN'); try {const results=[]; for (const statement of statements) results.push(await statement.run()); sql.exec('COMMIT'); return results;} catch (cause) {sql.exec('ROLLBACK'); throw cause;}}};
  return {sql,db,env:{DB:db, INTAKE_MIN_INTERVAL_SECONDS:'5', INTAKE_DAILY_CARDS_PER_USER:'10'}};
}

test('interactive and queued reads share a lease and interval', async () => {
  const {sql,db,env} = setup();
  const lease = await acquireInteractiveLease(env,10,'a');
  assert.equal(await claimIntakeJob(db,10,5),null);
  const context = {...env,__intakeInteractiveLease:lease};
  await reserveInteractiveAttempt(context,10);
  await assert.rejects(reserveInteractiveAttempt(context,11), {code:'rate_wait'});
  await releaseInteractiveLease(env,lease,false,11);
  assert.equal(await claimIntakeJob(db,14,5),null);
  const job = await claimIntakeJob(db,15,5); assert.equal(job.id,'job');
  await assert.rejects(acquireInteractiveLease(env,16,'a'), {code:'rate_wait'});
  sql.close();
});

test('quota errors impose a shared cooldown', async () => {
  const {sql,db,env} = setup();
  const lease = await acquireInteractiveLease(env,10,'a');
  await reserveInteractiveAttempt({...env,__intakeInteractiveLease:lease},10);
  await releaseInteractiveLease(env,lease,true,11);
  assert.equal(await claimIntakeJob(db,310,5),null);
  assert.equal((await claimIntakeJob(db,311,5)).id,'job');
  sql.close();
});

test('a user cannot exceed the daily reading allowance', async () => {
  const {sql,env} = setup(); env.INTAKE_DAILY_CARDS_PER_USER = '1';
  const lease = await acquireInteractiveLease(env,10,'a');
  await releaseInteractiveLease(env,lease,false,11);
  await assert.rejects(acquireInteractiveLease(env,20,'a'), {code:'rate_wait'});
  assert.equal(sql.prepare('SELECT cards FROM intake_daily_usage WHERE user_id = ?').get('a').cards,1);
  sql.close();
});
