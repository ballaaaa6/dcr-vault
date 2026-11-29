import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mergeIntakeReading, readingIsCurrent} from './intake-reading-merge.js';

test('preserves later edits including intentionally cleared values', () => {
  const merged = mergeIntakeReading({name:'',setName:'My set'}, {name:3,setName:1}, {name:1,setName:1},
    {name:'AI name',setName:'AI set',year:'2020',colorElements:['Red']});
  assert.equal(merged.draft.name, '');
  assert.equal(merged.draft.setName, 'My set');
  assert.equal(merged.draft.year, '2020');
  assert.deepEqual(merged.draft.colorElements, ['Red']);
  assert.ok(merged.preserved.includes('name'));
  assert.ok(merged.preserved.includes('setName'));
});

test('partial readings do not erase values and stale or deleted items cannot be updated', () => {
  assert.equal(mergeIntakeReading({name:'Existing'}, {}, {}, {name:''}).draft.name, 'Existing');
  const item = {deleted_at:null,save_status:'draft',reading_status:'reading',image_version:2};
  assert.equal(readingIsCurrent(item, {image_version:2}), true);
  assert.equal(readingIsCurrent(item, {image_version:1}), false);
  assert.equal(readingIsCurrent({...item,deleted_at:1}, {image_version:2}), false);
  assert.equal(readingIsCurrent({...item,save_status:'saved'}, {image_version:2}), false);
});

test('does not apply classification from a different game selected by the user', () => {
  const value = mergeIntakeReading({game:'One Piece', category:'Leader'}, {game:1}, {game:1},
    {game:'Pokémon',category:'Pokémon',colorElements:['Fire'],subtypeDetail:'Basic',name:'Name'});
  assert.equal(value.draft.game,'One Piece'); assert.equal(value.draft.category,'Leader');
  assert.equal(value.draft.colorElements,undefined); assert.equal(value.draft.name,'Name');
  assert.ok(value.preserved.includes('category'));
});
