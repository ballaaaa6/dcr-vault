import assert from 'node:assert/strict';
import {test} from 'node:test';
import {batchReady, missingBatchFields} from './batch-intake-validation.js';

test('ready selection requires the same intake fields and a unique normalized Cert', () => {
  const item = {id:'a',saveStatus:'draft',draft:{game:'Pokémon',language:'English',year:'2020',setName:'Set',cardNumber:'1',name:'A',rarity:'Rare',gradeLabel:'NM',certNumber:'12'}};
  assert.deepEqual(missingBatchFields(item), []);
  const images = [{itemId:'a',side:'front'}];
  assert.equal(batchReady(item,[item],[]),false);
  assert.equal(batchReady(item,[item],images),true);
  assert.equal(batchReady(item,[item,{id:'b',saveStatus:'draft',draft:{certNumber:'00000012'}}],images),false);
  assert.equal(batchReady({...item,draft:{...item.draft,certNumber:'not a cert'}},[],images),false);
});
