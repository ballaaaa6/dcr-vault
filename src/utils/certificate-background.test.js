import test from 'node:test';
import assert from 'node:assert/strict';
import {certificateBackground} from './certificate-background.js';

test('selects game artwork from public classification and safely falls back', () => {
  assert.equal(certificateBackground({game: 'One Piece', colorElements: ['Red']}), 'onepiece-red');
  assert.equal(certificateBackground({game: 'Yu-Gi-Oh!', subtypeDetail: 'Fusion Monster', colorElements: ['DARK']}), 'yugioh-origami-dark');
  assert.equal(certificateBackground({game: 'Yu-Gi-Oh!', category: 'Spell', colorElements: ['LIGHT']}), 'yugioh-origami-spell');
  assert.equal(certificateBackground({game: 'Yu-Gi-Oh!', category: 'Trap'}), 'yugioh-origami-trap');
  assert.equal(certificateBackground({game: 'Yu-Gi-Oh!', subtypeDetail: 'Spellcaster Monster'}), 'yugioh-monster');
  assert.equal(certificateBackground({game: 'Yu-Gi-Oh!'}), 'generic-fantasy');
  for (const attribute of ['dark', 'light', 'earth', 'water', 'fire', 'wind', 'divine']) {
    assert.equal(certificateBackground({game: 'Yu-Gi-Oh!', category: 'Monster', colorElements: [attribute.toUpperCase()]}), `yugioh-origami-${attribute}`);
  }
  assert.equal(certificateBackground({game: 'Magic: The Gathering', colorElements: ['Blue', 'Red']}), 'magic-multicolor');
  assert.equal(certificateBackground({game: 'One Piece'}), 'generic-sea');
  assert.equal(certificateBackground({game: 'Unknown game'}), 'generic-universal');
  assert.equal(certificateBackground({game: 'Pokémon', category: 'Pokemon', pokemonTypes: 'Fire'}), 'fire');
});
