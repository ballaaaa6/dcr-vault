import test from 'node:test';
import assert from 'node:assert/strict';
import {cardDetailRows} from './catalog-card-details.js';

test('shows the catalog subtype and leaves missing values empty without inventing rarity', () => {
  const fields = Object.fromEntries(cardDetailRows({card_no: '006', card_subtype: 'Grass', card_category: 'Pokémon', release_date: 'Jul 17, 2026'}));
  assert.equal(fields.Subtype, 'Grass');
  assert.equal(fields['Card Type'], 'Pokémon');
  assert.equal(fields['Card Number'], '#006');
  assert.equal(fields.Artist, '');
  assert.equal(fields['Release Date'], 'Jul 17, 2026');
});

test('accepts optional cross-game fields and does not render absent optional fields', () => {
  const fields = Object.fromEntries(cardDetailRows({card_subtype: 'Fusion', artist: 'Example', level: 8, cost: 0}));
  assert.equal(fields.Subtype, 'Fusion');
  assert.equal(fields.Artist, 'Example');
  assert.equal(fields.Level, '8');
  assert.equal(fields.Cost, '0');
  assert.equal('HP' in fields, false);
});
