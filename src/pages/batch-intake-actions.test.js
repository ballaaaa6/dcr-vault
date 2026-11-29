import assert from 'node:assert/strict';
import {test} from 'node:test';
import {addBatchFiles} from './batch-intake-actions.js';

test('continues adding later images when an individual upload fails', async () => {
  const notices = [], uploaded = [];
  const item = {id:'one',saveStatus:'draft',draft:{}};
  const state = {items:[item],images:[],async addItem() {throw new Error('unexpected new card');},
    async upload(id, side, file) {if (file.name === 'bad.jpg') throw new Error('network error'); uploaded.push([id,side,file.name]);}};
  const files = ['bad.jpg','good.jpg'].map(name => ({name,type:'image/jpeg',size:10}));
  assert.deepEqual(await addBatchFiles(state, files, (...args) => notices.push(args)), {added:1,failed:1});
  assert.deepEqual(uploaded,[['one','front','good.jpg']]);
  assert.match(notices[0][0],/bad\.jpg: network error/);
});
