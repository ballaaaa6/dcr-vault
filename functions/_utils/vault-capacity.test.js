import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readdirSync, readFileSync} from 'node:fs';
import {vaultCapacity} from './vault-capacity.js';
import {establishSession} from '../api/auth/google.js';
import {onRequestGet as listCodes, onRequestPost as codes} from '../api/vault-codes.js';
import {onRequestGet as invite} from '../invite/[token].js';
import {tokenHash} from './sessions.js';

const owner = 'ballaaaa6@gmail.com';
const now = Math.floor(Date.now() / 1000);

async function setup(t) {
  const sql = new DatabaseSync(':memory:');
  t.after(() => sql.close());
  const directory = new URL('../../migrations/', import.meta.url);
  for (const name of readdirSync(directory).filter(name => name.endsWith('.sql')).sort()) {
    sql.exec(readFileSync(new URL(name, directory), 'utf8'));
  }
  const prepare = query => {
    const bind = (...args) => {
      const statement = sql.prepare(query);
      return {
        first: async () => statement.get(...args),
        run: async () => ({meta:{changes:Number(statement.run(...args).changes)}}),
        all: async () => ({results:statement.all(...args)})
      };
    };
    return {...bind(), bind};
  };
  const DB = {prepare, async batch(list) {
    sql.exec('BEGIN');
    try {
      const results = [];
      for (const stmt of list) results.push(await stmt.all());
      sql.exec('COMMIT');
      return results;
    } catch (cause) {sql.exec('ROLLBACK'); throw cause;}
  }};
  for (const id of ['owner', 'a', 'b']) {
    sql.prepare('INSERT INTO users(id,google_sub,email,created_at,updated_at) VALUES (?,?,?,?,?)')
      .run(id, id, id === 'owner' ? owner : `${id}@gmail.com`, now, now);
    sql.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES (?,?,?,?)')
      .run(await tokenHash(id), id, now+1000, now);
  }
  const action = (id, body) => codes({env:{DB},request:new Request('https://vault.test/api/vault-codes', {
    method:'POST',headers:{Cookie:`dcr_session=${id}`,'Content-Type':'application/json'},body:JSON.stringify(body)
  })});
  return {sql, DB, action};
}

test('one card uses one slot, a full vault rejects inserts and deletion returns a slot', async t => {
  const {sql, DB} = await setup(t);
  const add = sql.prepare("INSERT INTO cards(id,user_id,name,cert_number,created_at,updated_at) VALUES (?,'a','Card',?,1,1)");
  for (let i = 0; i < 100; i++) add.run(`card-${i}`, String(i).padStart(8, '0'));
  sql.exec(`INSERT INTO card_images(card_id,user_id,side,object_key,content_type,byte_size,sha256,updated_at)
    VALUES ('card-0','a','front','one','image/jpeg',1,'x',1), ('card-0','a','back','two','image/jpeg',1,'y',1)`);
  assert.equal((await vaultCapacity(DB, 'a')).remaining, 0);
  assert.throws(() => add.run('extra', '00000101'), /vault_capacity_reached/);
  sql.exec("INSERT INTO intake_batches(id,user_id,created_at,updated_at,expires_at) VALUES ('batch','a',1,1,2)");
  sql.exec("INSERT INTO intake_items(id,batch_id,user_id,position,created_at,updated_at) VALUES ('draft','batch','a',0,1,1)");
  const addDraft = () => sql.exec(`INSERT INTO intake_images(item_id,user_id,side,object_key,content_type,byte_size,sha256,version,created_at)
    VALUES ('draft','a','front','draft-photo','image/jpeg',1,'x',1,1)`);
  assert.throws(addDraft, /vault_capacity_reached/);
  sql.exec("DELETE FROM cards WHERE id = 'card-0'");
  assert.equal((await vaultCapacity(DB, 'a')).remaining, 1);
  addDraft();
  add.run('extra', '00000101');
});

test('codes reject repeat use, support independent unlimited options and preserve disabled grants', async t => {
  const {sql, DB, action} = await setup(t);
  const create = {action:'create',label:'Reward',bonus:50,maxUses:2,expiresAt:null};
  assert.equal((await action('a', create)).status, 403);
  const {code} = await (await action('owner', create)).json();
  assert.match(code, /^DCR[A-Z0-9]{7}$/);
  const legacy = 'DCR-0123456789ABCDEF0123';
  sql.prepare('INSERT INTO vault_codes(id,digest,label,bonus,max_uses,created_at) VALUES (?,?,?,?,?,?)').run('legacy', await tokenHash(legacy), 'Legacy', 10, 1, now);
  assert.equal((await action('b', {action:'preview',code:legacy})).status, 200);
  const list = id => listCodes({env:{DB}, request:new Request('https://vault.test/api/vault-codes', {headers:{Cookie:`dcr_session=${id}`}})});
  assert.equal((await list('a')).status, 403);
  assert.equal((await (await list('owner')).json()).codes[0].code, code);
  assert.equal((await action('a', {action:'redeem',code})).status, 200);
  assert.equal((await action('a', {action:'redeem',code})).status, 409);
  const {id} = sql.prepare("SELECT id FROM vault_codes WHERE label = 'Reward'").get();
  await action('owner', {action:'disable',id});
  assert.equal((await action('b', {action:'redeem',code})).status, 409);
  assert.equal((await vaultCapacity(DB, 'a')).capacity, 150);
  assert.equal((await action('owner', {...create,bonus:null,maxUses:0})).status, 400);
  const unlimited = await (await action('owner', {...create,bonus:null,maxUses:1})).json();
  const attempts = await Promise.all(['a','b'].map(id => action(id, {action:'redeem',code:unlimited.code})));
  assert.deepEqual(attempts.map(response => response.status).sort(), [200,409]);
  const both = await (await action('owner', {...create,bonus:null,maxUses:null})).json();
  assert.equal((await action('a', {action:'redeem',code:both.code})).status, 200);
  assert.equal((await action('b', {action:'redeem',code:both.code})).status, 200);
  assert.equal((await action('a', {action:'redeem',code:both.code})).status, 409);
  assert.equal((await vaultCapacity(DB, 'b')).capacity, null);
});

test('the latest invite credits both sides once when the Google account is first created', async t => {
  const {sql, DB} = await setup(t);
  sql.exec("INSERT INTO vault_invite_links VALUES ('a','AAAAAAAAAA'), ('b','BBBBBBBBBB')");
  const cookies = [];
  for (const token of ['AAAAAAAAAA','BBBBBBBBBB']) {
    const response = await invite({request:new Request('https://vault.test/invite/' + token),env:{DB},params:{token}});
    assert.equal(response.status, 302);
    cookies.push(response.headers.get('Set-Cookie').split(';')[0]);
  }
  const signIn = cookie => establishSession({sub:'new',email:'new@gmail.com',name:'New'},
    new Request('https://vault.test/api/auth/google', {headers:{Cookie:cookie}}), {DB});
  const {user} = await (await signIn(cookies[1])).json();
  await signIn(cookies[0]);
  assert.equal((await vaultCapacity(DB, 'a')).capacity, 100);
  assert.equal((await vaultCapacity(DB, 'b')).capacity, 150);
  assert.equal((await vaultCapacity(DB, user.id)).capacity, 150);
  assert.equal(sql.prepare('SELECT count(*) n FROM vault_referrals').get().n, 1);
});
