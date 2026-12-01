import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mergeIntakeReading, readingIsCurrent} from './intake-reading-merge.js';

test('applies Gemini values over prior and concurrent edits while preserving empty results', () => {
  const merged = mergeIntakeReading({game:'Legends of Runeterra',name:'User',setName:'Set'}, {game:1,name:3}, {game:1,name:1},
    {game:'Riftbound: League of Legends',name:'Loyal Poro',setName:'',colorElements:['Yellow']});
  assert.equal(merged.draft.game,'Riftbound: League of Legends');
  assert.equal(merged.draft.name,'Loyal Poro');
  assert.equal(merged.draft.setName,'Set');
  assert.deepEqual(merged.draft.colorElements,['Yellow']);
  assert.ok(merged.applied.includes('game'));
  assert.ok(merged.preserved.includes('setName'));
});

test('stale or deleted items cannot be updated', () => {
  const item = {deleted_at:null,save_status:'draft',reading_status:'reading',image_version:2};
  assert.equal(readingIsCurrent(item, {image_version:2}), true);
  assert.equal(readingIsCurrent(item, {image_version:1}), false);
  assert.equal(readingIsCurrent({...item,deleted_at:1}, {image_version:2}), false);
  assert.equal(readingIsCurrent({...item,save_status:'saved'}, {image_version:2}), false);
});
