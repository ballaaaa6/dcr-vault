import test from 'node:test';
import assert from 'node:assert/strict';
import {collectionSummary} from './collection-summary.js';

test('counts distinct sets per normalized game and ignores empty fields', () => {
  const summary = collectionSummary([
    {game: 'Pokémon TCG', setName: 'Celebrations'},
    {game: 'Pokemon', setName: '25th Celebration'},
    {game: 'One Piece', setName: 'Celebrations'},
    {game: '', setName: ''},
  ]);
  assert.equal(summary.sets, 2);
  assert.equal(summary.games.length, 2);
});
