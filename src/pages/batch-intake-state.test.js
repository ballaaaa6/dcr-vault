import assert from 'node:assert/strict';
import {test} from 'node:test';
import {BatchIntakeState} from './batch-intake-state.js';

function fixture() {
  const data = {id:'one',version:0,imageVersion:0,draft:{},saveStatus:'draft',readingStatus:'idle'};
  const calls = [];
  const client = {
    updateIntakeItem: async (id, version, fields) => {calls.push(['update',version,fields]); Object.assign(data.draft,fields); data.version++; return {item:{...data,draft:{...data.draft}}};},
    uploadIntakeImage: async (id, side, version) => {calls.push(['upload',version]); data.version++; data.imageVersion++; return {version:data.version,imageVersion:data.imageVersion};},
    saveIntakeItem: async (id, version) => {calls.push(['save',version]); return {status:'saved',cardId:id};}
  };
  const state = new BatchIntakeState(client); state.batch = {id:'batch'}; state.items = [{...data,draft:{}}];
  return {state,calls,client};
}

test('queues a large selection in bounded requests without losing results', async () => {
  const {state,client} = fixture(), calls = [];
  state.items = Array.from({length: 101}, (_, index) => ({id:String(index), draft:{}, readingStatus:'idle'}));
  client.identifyIntakeItems = async (_batch, ids) => {calls.push(ids); return {queued:ids, skipped:[]};};
  const result = await state.identify(state.items.map(item => item.id));
  assert.deepEqual(calls.map(ids => ids.length), [50,50,1]);
  assert.equal(result.queued.length,101);
  assert.ok(state.items.every(item => item.readingStatus === 'queued'));
});

test('prevents a second identification while the first request is starting', async () => {
  const {state,client} = fixture();
  let release, calls = 0;
  client.identifyIntakeItems = async () => {calls++; await new Promise(resolve => {release = resolve;}); return {queued:['one'], skipped:[]};};
  const first = state.identify(['one']);
  assert.equal(state.item('one').identifyPending, true);
  assert.deepEqual(await state.identify(['one']), {queued:[], skipped:[]});
  await new Promise(resolve => setTimeout(resolve, 0));
  release(); await first;
  assert.equal(calls, 1);
  assert.equal(state.item('one').identifyPending, false);
  assert.equal(state.item('one').readingStatus, 'queued');
});

test('serializes draft edits, image changes and save by item version', async () => {
  const {state,calls} = fixture();
  state.stage('one','name','Pikachu');
  const upload = state.upload('one','front',{type:'image/jpeg',size:10});
  const save = state.save('one');
  await Promise.all([upload,save]);
  assert.deepEqual(calls,[['update',0,{name:'Pikachu'}],['upload',1],['save',2]]);
  assert.equal(state.item('one').saveStatus,'saved');
});

test('switches between active batches without discarding unsaved changes', async () => {
  const {state,client} = fixture();
  state.batches = [{id:'batch'},{id:'other'}];
  client.getIntakeBatch = async () => ({batch:{id:'other'},items:[{id:'two',version:0,draft:{name:'Other'},saveStatus:'draft'}],images:[]});
  state.stage('one','name','Pending');
  await assert.rejects(state.switchBatch('other'),/Wait for current changes/);
  assert.equal(state.batch.id,'batch'); assert.equal(state.item('one').draft.name,'Pending');
  await state.flush('one'); await state.switchBatch('other');
  assert.equal(state.batch.id,'other'); assert.equal(state.item('two').draft.name,'Other');
});

test('retains a newer edit when an earlier request finishes', async () => {
  const {state,client} = fixture(); let finish;
  const original = client.updateIntakeItem;
  client.updateIntakeItem = async (...args) => {if (!finish) {await new Promise(resolve => {finish=resolve;});} return original(...args);};
  state.stage('one','name','First');
  const flush = state.flush('one');
  await Promise.resolve(); await Promise.resolve();
  state.stage('one','name','Second'); finish(); await flush;
  assert.equal(state.item('one').draft.name,'Second');
  assert.equal(state.pending.size,0);
  assert.equal(state.item('one').version,2);
});

test('keeps unsent values after a failed update and retries them later', async () => {
  const {state,client} = fixture(), original = client.updateIntakeItem;
  client.updateIntakeItem = async () => {throw new Error('offline');};
  state.stage('one','name','Saved locally');
  await assert.rejects(state.flush('one'));
  assert.equal(state.pending.get('one').name,'Saved locally');
  client.updateIntakeItem = original;
  await state.flush('one');
  assert.equal(state.pending.size,0);
  assert.equal(state.item('one').draft.name,'Saved locally');
});

test('rebases local edits when a different field changes on the server', async () => {
  const {state,client} = fixture(); let calls = 0;
  client.updateIntakeItem = async (_id, version, fields) => {
    calls++;
    if (calls === 1) throw Object.assign(new Error('changed'), {code:'draft_changed',item:{id:'one',version:1,saveStatus:'draft',draft:{setName:'AI set'}}});
    assert.equal(version,1); return {item:{id:'one',version:2,saveStatus:'draft',draft:{setName:'AI set',...fields}}};
  };
  state.stage('one','name','User name'); await state.flush('one');
  assert.deepEqual(state.item('one').draft,{setName:'AI set',name:'User name'});
  assert.equal(calls,2);
});

test('does not overwrite a conflicting edit made elsewhere', async () => {
  const {state,client} = fixture();
  client.updateIntakeItem = async () => {throw Object.assign(new Error('changed'), {code:'draft_changed',item:{id:'one',version:1,saveStatus:'draft',draft:{name:'Other tab'}}});};
  state.stage('one','name','My edit');
  await assert.rejects(state.flush('one'),/changed/);
  assert.equal(state.item('one').draft.name,'My edit');
  assert.equal(state.pending.get('one').name,'My edit');
  assert.equal(state.item('one').conflict.draft.name,'Other tab');
});

test('overwrites a conflicting field only after explicit resolution', async () => {
  const {state,client} = fixture(); let calls = 0;
  client.updateIntakeItem = async (_id, version, fields) => {
    calls++;
    if (calls === 1) throw Object.assign(new Error('changed'), {code:'draft_changed',item:{id:'one',version:1,saveStatus:'draft',draft:{name:'Other tab'}}});
    assert.equal(version,1); return {item:{id:'one',version:2,saveStatus:'draft',draft:{...fields}}};
  };
  state.stage('one','name','My edit'); await assert.rejects(state.flush('one'));
  await state.resolveConflict('one');
  assert.equal(state.item('one').draft.name,'My edit'); assert.equal(state.pending.size,0);
  assert.equal(state.item('one').conflict,null);
});
