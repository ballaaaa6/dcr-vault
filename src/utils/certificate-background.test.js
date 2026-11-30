import test from 'node:test';
import assert from 'node:assert/strict';
import {certificateBackground} from './certificate-background.js';

test('selects game artwork from public classification and safely falls back', () => {
  assert.equal(certificateBackground({game: 'One Piece', colorElements: ['Red']}), 'onepiece-red');
  assert.equal(certificateBackground({game: 'Yu-Gi-Oh!', subtypeDetail: 'Fusion Monster'}), 'yugioh-fusion');
  assert.equal(certificateBackground({game: 'Magic: The Gathering', colorElements: ['Blue', 'Red']}), 'magic-multicolor');
  assert.equal(certificateBackground({game: 'One Piece'}), 'generic-sea');
  assert.equal(certificateBackground({game: 'Unknown game'}), 'generic-universal');
  assert.equal(certificateBackground({game: 'Pokémon', category: 'Pokemon', pokemonTypes: 'Fire'}), 'fire');
});
