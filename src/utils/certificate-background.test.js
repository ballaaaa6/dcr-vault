import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {certificateBackground} from './certificate-background.js';
import {vaultCanonicalColor} from './vault-canonical-color.js';
import {vaultColorZone} from './vault-color-zone.js';

test('certificate artwork uses the same color zone as the Vault', () => {
  for (const card of [
    {game: 'Pokémon', category: 'Pokemon', pokemonTypes: 'Fire'},
    {game: 'One Piece', colorElements: ['Red']},
    {game: 'Yu-Gi-Oh!', category: 'Spell'},
    {game: 'Magic: The Gathering', colorElements: ['Blue', 'Red']}
  ]) {
    const zone = vaultColorZone(vaultCanonicalColor(card));
    assert.ok(zone);
    assert.equal(certificateBackground(card), String(zone).padStart(2, '0'));
  }
  assert.equal(certificateBackground({game: 'Unknown game'}), null);
  assert.equal(certificateBackground({backgroundZone: 12}), '12');
  assert.equal(certificateBackground({backgroundZone: 25}), null);
});

test('all zones have both certificate artwork themes', () => {
  for (let zone = 1; zone <= 24; zone++) {
    for (const theme of ['day', 'night']) {
      const file = `../../public/assets/cert-background/zones/${String(zone).padStart(2, '0')}-${theme}.webp`;
      assert.ok(existsSync(new URL(file, import.meta.url)), file);
    }
  }
});
