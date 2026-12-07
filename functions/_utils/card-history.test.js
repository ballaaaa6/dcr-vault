import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync, readdirSync} from 'node:fs';
import {onRequestGet} from '../api/cards/[id]/history.js';
import {tokenHash} from './sessions.js';

test('history is private, ordered, atomic, and captures location changes without notes', async () => {
  const sql = new DatabaseSync(':memory:');
  for (const file of readdirSync(new URL('../../migrations/', import.meta.url)).filter(name => name.endsWith('.sql')).sort()) sql.exec(readFileSync(new URL(`../../migrations/${file}`, import.meta.url), 'utf8'));
  for (const id of ['a', 'b']) {
    sql.prepare('INSERT INTO users(id,google_sub,email,created_at,updated_at) VALUES(?,?,?,?,?)').run(id,id,id,0,0);
    sql.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(await tokenHash(id),id,Math.floor(Date.now()/1000)+1000,0);
  }
  sql.exec("INSERT INTO cards(id,user_id,name,cert_number,created_at,updated_at) VALUES('c','a','Card','00000001',10,10); INSERT INTO storage_locations(id,user_id,name,name_key) VALUES('l','a','Box','box'); UPDATE cards SET name='New', notes='secret', storage_location_id='l' WHERE id='c'; UPDATE storage_locations SET name='Binder' WHERE id='l'; UPDATE cards SET storage_location_id=NULL WHERE id='c';");
  const DB = {prepare: query => ({bind: (...values) => ({first: async () => sql.prepare(query).get(...values) || null, all: async () => ({results: sql.prepare(query).all(...values)})})})};
  const request = user => new Request('https://vault.test/api/cards/c/history', {headers:{Cookie:`dcr_session=${user}`}});
  const call = user => onRequestGet({request:request(user),env:{DB},params:{id:'c'}});
  assert.equal((await call('b')).status,404);
  const events = (await (await call('a')).json()).events;
  assert.deepEqual(events.map(event => event.kind), ['updated','updated','updated','created']);
  assert.deepEqual(events[0].changes[0], {label:'Storage location',before:'Binder',after:null});
  assert.deepEqual(events[1].changes[0], {label:'Storage location',before:'Box',after:'Binder'});
  assert.ok(!JSON.stringify(events).includes('secret'));
  assert.ok(events.every((event, index) => !index || event.id < events[index - 1].id));
  const count = events.length;
  sql.exec("UPDATE cards SET name='New' WHERE id='c'");
  assert.equal(sql.prepare('SELECT count(*) AS n FROM card_history').get().n,count);
  sql.exec("DELETE FROM cards WHERE id='c'");
  assert.equal(sql.prepare('SELECT count(*) AS n FROM card_history').get().n,0);
  sql.close();
});

test('history pages remain in descending order without duplicating the creation event', async () => {
  const sql = new DatabaseSync(':memory:');
  for (const file of readdirSync(new URL('../../migrations/', import.meta.url)).filter(name => name.endsWith('.sql')).sort()) sql.exec(readFileSync(new URL(`../../migrations/${file}`, import.meta.url), 'utf8'));
  sql.exec("INSERT INTO users(id,google_sub,email,created_at,updated_at) VALUES('a','a','a',0,0); INSERT INTO cards(id,user_id,name,cert_number,created_at,updated_at) VALUES('c','a','Card','00000001',1,1);");
  sql.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(await tokenHash('a'),'a',Math.floor(Date.now()/1000)+1000,0);
  for (let index = 0; index < 25; index++) sql.prepare('UPDATE cards SET name = ? WHERE id = ?').run(`Card ${index}`, 'c');
  const DB = {prepare: query => ({bind: (...values) => ({first: async () => sql.prepare(query).get(...values) || null, all: async () => ({results: sql.prepare(query).all(...values)})})})};
  const page = async cursor => (await (await onRequestGet({request:new Request(`https://vault.test/api/cards/c/history${cursor ? `?before=${cursor}` : ''}`, {headers:{Cookie:'dcr_session=a'}}), env:{DB},params:{id:'c'}})).json());
  const first = await page('');
  const second = await page(first.nextCursor);
  const events = [...first.events, ...second.events];
  assert.equal(events.length,26);
  assert.equal(new Set(events.map(event => event.id)).size,26);
  assert.ok(events.every((event, index) => !index || event.id < events[index - 1].id));
  assert.equal(events.at(-1).kind,'created');
  assert.equal(second.nextCursor,null);
  sql.close();
});

 test('stale card edits fail without changing cards, locations or showcases', async () => {
  const {onRequestPatch} = await import('../api/cards/[id].js');
  const sql = new DatabaseSync(':memory:');
  for (const file of readdirSync(new URL('../../migrations/', import.meta.url)).filter(name => name.endsWith('.sql')).sort()) sql.exec(readFileSync(new URL(`../../migrations/${file}`, import.meta.url), 'utf8'));
  sql.exec("INSERT INTO users(id,google_sub,email,created_at,updated_at) VALUES('a','a','a',0,0); INSERT INTO cards(id,user_id,name,cert_number,created_at,updated_at) VALUES('c','a','Card','00000001',1,1); INSERT INTO collections(id,user_id,name,name_key) VALUES('g','a','Group','group');");
  sql.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(await tokenHash('a'),'a',Math.floor(Date.now()/1000)+1000,0);
  const DB = {prepare: query => ({bind: (...values) => ({versionRead: query.startsWith('SELECT history_version'), first: async () => sql.prepare(query).get(...values) || null, all: async () => ({results: sql.prepare(query).all(...values)}), run: async () => ({success:true,meta:{changes:Number(sql.prepare(query).run(...values).changes)}})})}), batch: async statements => { sql.exec('BEGIN'); try { const results = []; for (const statement of statements) results.push(await (statement.versionRead ? statement.all() : statement.run())); sql.exec('COMMIT'); return results; } catch (error) { sql.exec('ROLLBACK'); throw error; } }};
  const patch = async body => onRequestPatch({request:new Request('https://vault.test/api/cards/c', {method:'PATCH',headers:{Cookie:'dcr_session=a',Origin:'https://vault.test','Content-Type':'application/json'},body:JSON.stringify(body)}),env:{DB},params:{id:'c'}});
  assert.equal((await patch({name:'First',historyVersion:0})).status,200);
  assert.equal(sql.prepare('SELECT history_version FROM cards WHERE id = ?').get('c').history_version,1);
  const conflict = await patch({name:'Stale',historyVersion:0});
  assert.equal(conflict.status,409);
  assert.equal((await conflict.json()).code,'card_changed');
  assert.equal((await patch({storageLocation:'Shelf',position:'Top',collectionIds:['g'],historyVersion:0})).status,409);
  assert.equal(sql.prepare('SELECT count(*) AS n FROM storage_locations').get().n,0);
  assert.equal(sql.prepare('SELECT count(*) AS n FROM collection_cards').get().n,0);
  assert.equal(sql.prepare('SELECT count(*) AS n FROM card_history_write_guard').get().n,0);
  assert.equal(sql.prepare('SELECT name FROM cards WHERE id = ?').get('c').name,'First');
  assert.equal(sql.prepare('SELECT count(*) AS n FROM card_history').get().n,2);
  assert.equal((await patch({storageLocation:'Shelf',position:'Top',collectionIds:['g'],historyVersion:1})).status,200);
  assert.equal(sql.prepare('SELECT history_version FROM cards WHERE id = ?').get('c').history_version,3);
  sql.exec("UPDATE storage_locations SET name='New Shelf' WHERE name='Shelf'");
  assert.equal(sql.prepare('SELECT history_version FROM cards WHERE id = ?').get('c').history_version,4);
  assert.equal((await patch({name:'Outdated',historyVersion:3})).status,409);
  sql.close();
});

 test('a history write failure rolls back the card update', () => {
  const sql = new DatabaseSync(':memory:');
  for (const file of readdirSync(new URL('../../migrations/', import.meta.url)).filter(name => name.endsWith('.sql')).sort()) sql.exec(readFileSync(new URL(`../../migrations/${file}`, import.meta.url), 'utf8'));
  sql.exec("INSERT INTO users(id,google_sub,email,created_at,updated_at) VALUES('a','a','a',0,0); INSERT INTO cards(id,user_id,name,cert_number,created_at,updated_at) VALUES('c','a','Card','00000001',1,1); CREATE TRIGGER reject_history BEFORE INSERT ON card_history BEGIN SELECT RAISE(ABORT, 'history unavailable'); END;");
  assert.throws(() => sql.exec("UPDATE cards SET name='Changed' WHERE id='c'"), /history unavailable/);
  assert.deepEqual({...sql.prepare("SELECT name,history_version FROM cards WHERE id='c'").get()}, {name:'Card',history_version:0});
  assert.equal(sql.prepare('SELECT count(*) AS n FROM card_history').get().n,1);
  sql.close();
});

test('legacy cards show their real creation date without inventing prior changes', async () => {
  const sql = new DatabaseSync(':memory:');
  const files = readdirSync(new URL('../../migrations/', import.meta.url)).filter(name => name.endsWith('.sql')).sort();
  for (const file of files.filter(name => !name.startsWith('0028_'))) sql.exec(readFileSync(new URL(`../../migrations/${file}`, import.meta.url), 'utf8'));
  sql.exec("INSERT INTO users(id,google_sub,email,created_at,updated_at) VALUES('a','a','a',0,0); INSERT INTO cards(id,user_id,name,cert_number,created_at,updated_at) VALUES('c','a','Card','00000001',123,456);");
  sql.exec(readFileSync(new URL('../../migrations/0028_card_history.sql', import.meta.url), 'utf8'));
  sql.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(await tokenHash('a'),'a',Math.floor(Date.now()/1000)+1000,0);
  const DB = {prepare: query => ({bind: (...values) => ({first: async () => sql.prepare(query).get(...values) || null, all: async () => ({results: sql.prepare(query).all(...values)})})})};
  const response = await onRequestGet({request:new Request('https://vault.test/api/cards/c/history',{headers:{Cookie:'dcr_session=a'}}),env:{DB},params:{id:'c'}});
  assert.deepEqual((await response.json()).events,[{id:0,occurredAt:123,kind:'created',changes:[]}]);
  sql.close();
});

test('bulk location moves, renames, and deletion preserve per-card history', async () => {
  const locationApi = await import('../api/storage-locations.js');
  const sql = new DatabaseSync(':memory:');
  for (const file of readdirSync(new URL('../../migrations/', import.meta.url)).filter(name => name.endsWith('.sql')).sort()) sql.exec(readFileSync(new URL(`../../migrations/${file}`, import.meta.url), 'utf8'));
  sql.exec("INSERT INTO users(id,google_sub,email,created_at,updated_at) VALUES('a','a','a',0,0); INSERT INTO cards(id,user_id,name,cert_number,created_at,updated_at,storage_position) VALUES('1','a','Card 1','00000001',1,1,'P1'),('2','a','Card 2','00000002',1,1,'P2'); INSERT INTO storage_locations(id,user_id,name,name_key) VALUES('l','a','Box','box');");
  sql.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(await tokenHash('a'),'a',Math.floor(Date.now()/1000)+1000,0);
  const DB = {prepare: query => ({bind: (...values) => ({first: async () => sql.prepare(query).get(...values) || null, all: async () => ({results: sql.prepare(query).all(...values)}), run: async () => ({success:true,meta:{changes:Number(sql.prepare(query).run(...values).changes)}})})}), batch: async statements => { sql.exec('BEGIN'); try { const results=[]; for (const statement of statements) results.push(await statement.run()); sql.exec('COMMIT'); return results; } catch (error) { sql.exec('ROLLBACK'); throw error; } }};
  const call = (handler, method, body) => handler({request:new Request('https://vault.test/api/storage-locations', {method,headers:{Cookie:'dcr_session=a',Origin:'https://vault.test','Content-Type':'application/json'},body:JSON.stringify(body)}),env:{DB}});
  assert.equal((await call(locationApi.onRequestPut,'PUT',{id:'l',add:['1','2'],remove:[]})).status,200);
  assert.equal((await call(locationApi.onRequestPatch,'PATCH',{id:'l',name:'Binder'})).status,200);
  assert.equal((await call(locationApi.onRequestDelete,'DELETE',{id:'l',clearPositions:true})).status,200);
  for (const id of ['1','2']) {
    const rows = sql.prepare('SELECT kind,changes FROM card_history WHERE card_id = ? ORDER BY id').all(id);
    assert.deepEqual(rows.map(row => row.kind),['created','updated','updated','updated']);
    assert.deepEqual(JSON.parse(rows[1].changes)[0],{label:'Storage location',before:null,after:'Box'});
    assert.deepEqual(JSON.parse(rows[2].changes)[0],{label:'Storage location',before:'Box',after:'Binder'});
    const last = JSON.parse(rows[3].changes);
    assert.deepEqual(last.find(item => item.label === 'Storage location'),{label:'Storage location',before:'Binder',after:null});
    assert.deepEqual(last.find(item => item.label === 'Position'),{label:'Position',before:`P${id}`,after:''});
  }
  sql.close();
});

test('legacy creation event is paginated after exactly 20 changes', async () => {
  const sql = new DatabaseSync(':memory:');
  const files = readdirSync(new URL('../../migrations/', import.meta.url)).filter(name => name.endsWith('.sql')).sort();
  for (const file of files.filter(name => !name.startsWith('0028_'))) sql.exec(readFileSync(new URL(`../../migrations/${file}`, import.meta.url), 'utf8'));
  sql.exec("INSERT INTO users(id,google_sub,email,created_at,updated_at) VALUES('a','a','a',0,0); INSERT INTO cards(id,user_id,name,cert_number,created_at,updated_at) VALUES('c','a','Card','00000001',123,123);");
  sql.exec(readFileSync(new URL('../../migrations/0028_card_history.sql', import.meta.url), 'utf8'));
  sql.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(await tokenHash('a'),'a',Math.floor(Date.now()/1000)+1000,0);
  for (let i = 0; i < 20; i++) sql.prepare('UPDATE cards SET name=? WHERE id=?').run(`Name ${i}`,'c');
  const DB = {prepare: query => ({bind: (...values) => ({first: async () => sql.prepare(query).get(...values) || null, all: async () => ({results: sql.prepare(query).all(...values)})})})};
  const page = async cursor => (await (await onRequestGet({request:new Request(`https://vault.test/api/cards/c/history${cursor ? `?before=${cursor}` : ''}`,{headers:{Cookie:'dcr_session=a'}}),env:{DB},params:{id:'c'}})).json());
  const first = await page('');
  assert.equal(first.events.length,20);
  assert.equal(first.nextCursor,'created');
  const second = await page(first.nextCursor);
  assert.deepEqual(second.events,[{id:0,occurredAt:123,kind:'created',changes:[]}]);
  assert.equal(second.nextCursor,null);
  sql.close();
});
