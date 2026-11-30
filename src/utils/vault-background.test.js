import assert from 'node:assert/strict';
import {test} from 'node:test';
import {vaultBackground, vaultBackgroundStyle} from './vault-background.js';
import {CARD_GAMES, normalizeGameName} from './card-games.js';

test('selects a known background from each classification and falls back safely', () => {
  assert.equal(vaultBackground({category: 'Pokémon', pokemonTypes: 'Fire, Water'}), 'fire');
  assert.equal(vaultBackground({category: 'Trainer', trainerType: ' Pokémon Tool '}), 'pokemon-tool');
  assert.equal(vaultBackground({category: 'Energy', energyKind: 'Special'}), 'special-energy');
  assert.equal(vaultBackground({category: 'Pokemon', pokemonTypes: 'Unknown'}), 'unknown');
  assert.equal(vaultBackground({}), 'unknown');
});

test('keeps Pokémon backgrounds and assigns stable distinct hues to other game types', () => {
  assert.equal(vaultBackgroundStyle({game: 'Pokémon', category: 'Pokémon', pokemonTypes: 'Fire'}), '');
  const red = vaultBackgroundStyle({game: 'One Piece', colorElements: ['Red']});
  const blue = vaultBackgroundStyle({game: 'One Piece', colorElements: ['Blue']});
  const repeat = vaultBackgroundStyle({game: 'One Piece', colorElements: ['Red']});
  assert.notEqual(red, blue);
  assert.equal(red, repeat);
  assert.notEqual(
    vaultBackgroundStyle({game: 'Yu-Gi-Oh!', category: 'Monster', subtypeDetail: 'Fusion'}),
    vaultBackgroundStyle({game: 'Yu-Gi-Oh!', category: 'Spell'})
  );
  assert.notEqual(
    vaultBackgroundStyle({game: 'Magic: The Gathering', category: 'Creature'}),
    vaultBackgroundStyle({game: 'Digimon', category: 'Creature'})
  );
});

test('assigns a background color strategy to every registered non-Pokémon game', () => {
  const unsupported = CARD_GAMES.filter(game => normalizeGameName(game) !== 'Pokémon');
  assert.equal(unsupported.length, 198);
  for (const game of unsupported) assert.ok(vaultBackgroundStyle({game}), `Missing Block 1 color for ${game}`);
});
