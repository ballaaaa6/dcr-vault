import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import worker from '../../workers/intake/handlers.js';

test('a wake blocked by an existing admission time keeps the job queued for scheduled recovery', async () => {
  const sql = new DatabaseSync(':memory:');
  for (const name of ['0001_users_sessions_cards','0031_intake_batches','0032_intake_dispatch_milliseconds']) {
    sql.exec(readFileSync(new URL(`../../migrations/${name}.sql`, import.meta.url), 'utf8'));
  }
  sql.exec("INSERT INTO users(id,google_sub,email,created_at,updated_at) VALUES ('a','a','a',0,0)");
  sql.exec("INSERT INTO intake_jobs(id,user_id,status,next_attempt_at,model,contract_version,created_at,updated_at) VALUES ('job','a','queued',1,'m','1',1,1)");
  sql.prepare('UPDATE intake_rate_state SET next_dispatch_ms = ?').run(Date.now() + 60000);
  const db = {prepare: query => ({bind: (...values) => ({
    first: async () => sql.prepare(query).get(...values) || null,
    run: async () => /RETURNING/.test(query) ? {results:sql.prepare(query).all(...values)} : {meta:{changes:Number(sql.prepare(query).run(...values).changes)}}
  })}), batch: async statements => {sql.exec('BEGIN'); try {const results = []; for (const statement of statements) results.push(await statement.run()); sql.exec('COMMIT'); return results;} catch (cause) {sql.exec('ROLLBACK'); throw cause;}}};
  const sent = []; let acked = false;
  await worker.queue({messages:[{body:{type:'intake-wake'},ack:() => {acked = true;}}]},
    {DB:db,INTAKE_IMAGES:{},INTAKE_EXECUTION:{},INTAKE_QUEUE:{send:async (...args) => sent.push(args)}});
  assert.equal(acked,true);
  assert.deepEqual(sent,[]);
  assert.equal(sql.prepare("SELECT status FROM intake_jobs WHERE id = 'job'").get().status,'queued');
  sql.close();
});
