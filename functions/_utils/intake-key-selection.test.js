import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {keyIdentifier} from './gemini-usage.js';
import {selectIntakeKey} from './intake-key-selection.js';

test('skips a key cooling down without pausing other projects', async () => {
  const sql = new DatabaseSync(':memory:');
  sql.exec('CREATE TABLE gemini_rotation(id INTEGER PRIMARY KEY, sequence INTEGER); INSERT INTO gemini_rotation VALUES (1, -1); CREATE TABLE intake_key_cooldowns(key_id TEXT PRIMARY KEY, retry_after INTEGER NOT NULL)');
  sql.prepare('INSERT INTO intake_key_cooldowns VALUES (?, ?)').run(await keyIdentifier('one'),200);
  const db = {prepare: query => ({first:async () => sql.prepare(query).get(), bind:(...values) => ({first:async () => sql.prepare(query).get(...values)})})};
  const selected = await selectIntakeKey({DB:db}, ['one','two'],100);
  assert.equal(selected.slot,1);
  sql.prepare('INSERT INTO intake_key_cooldowns VALUES (?, ?)').run(await keyIdentifier('two'),200);
  await assert.rejects(selectIntakeKey({DB:db}, ['one','two'],100), {code:'quota'});
  assert.ok((await selectIntakeKey({DB:db}, ['one','two'],201)).slot < 2);
  sql.close();
});
