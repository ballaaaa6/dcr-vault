import assert from 'node:assert/strict';
import {test} from 'node:test';
import {collectionItems} from './collections-view.js';

test('showcase badge follows sharing status even when a link is retained', () => {
  const group = {id: 'one', name: 'Cards', cardIds: [], shareToken: 'Abcd1234'};
  assert.match(collectionItems([{...group, shareEnabled: 0}], []), />Private<\/span>/);
  assert.match(collectionItems([{...group, shareEnabled: 1}], []), />Public<\/span>/);
});
