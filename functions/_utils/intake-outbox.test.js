import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {dispatchIntakeOutbox} from './intake-outbox.js';

test('outbox retries failed queue delivery and marks successful deliveries', async () => {
  const sql = new DatabaseSync(':memory:');
  for (const name of ['0001_users_sessions_cards','0031_intake_batches']) sql.exec(readFileSync(new URL(`../../migrations/${name}.sql`, import.meta.url), 'utf8'));
  sql.exec("INSERT INTO users(id,google_sub,email,created_at,updated_at) VALUES ('a','a','a',0,0)");
  sql.exec("INSERT INTO intake_jobs(id,user_id,status,next_attempt_at,model,contract_version,created_at,updated_at) VALUES ('job','a','queued',1,'model','1',1,1)");
  sql.exec("INSERT INTO intake_outbox(id,job_id,next_attempt_at,created_at) VALUES ('one','job',1,1),('two','job',1,1)");
  const db = {prepare: query => ({bind: (...values) => ({all: async () => ({results:sql.prepare(query).all(...values)}), run: async () => ({meta:{changes:Number(sql.prepare(query).run(...values).changes)}})})})};
  const messages = [], queue = {send: async message => {if (message.outboxId === 'two') throw new Error('unavailable'); messages.push(message);}};
  assert.deepEqual(await dispatchIntakeOutbox(db, queue, 10), {sent:1,failed:1});
  assert.deepEqual(messages, [{type:'intake-wake',outboxId:'one'}]);
  assert.equal(sql.prepare("SELECT status FROM intake_outbox WHERE id = 'one'").get().status,'sent');
  assert.equal(sql.prepare("SELECT next_attempt_at FROM intake_outbox WHERE id = 'two'").get().next_attempt_at,70);
  assert.deepEqual(await dispatchIntakeOutbox(db, queue, 11), {sent:0,failed:0});
  sql.close();
});
