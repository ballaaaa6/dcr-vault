import test from 'node:test';
import assert from 'node:assert/strict';
import {listRow} from '../components/card-item.js';

const card = {id: '1', name: 'Card', setName: 'Set', year: '2024', certNumber: '1', gradeLabel: '10'};

test('vault row uses the assigned canonical color for a mapped classification', () => {
  const row = listRow({...card, game: 'One Piece', colorElements: ['Red', 'Blue']});
  assert.match(row, /data-vault-canonical-color/);
  assert.match(row, /--vault-tint:var\(--vault-color-one-piece-red\)/);
  assert.doesNotMatch(row, /data-vault-game-color/);
});

test('unrecognized classifications do not claim an assigned canonical color', () => {
  const row = listRow({...card, game: 'Digimon', colorElements: ['not-yet-mapped']});
  assert.doesNotMatch(row, /data-vault-canonical-color/);
  assert.doesNotMatch(row, /data-vault-game-color|--vault-game-hue/);
  assert.match(row, /data-card-id="1"/);
});
