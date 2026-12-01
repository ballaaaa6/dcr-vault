import assert from 'node:assert/strict';
import {test} from 'node:test';
import {listRow} from '../components/card-item.js';
import {vaultCanonicalColor} from './vault-canonical-color.js';
import {vaultColorZone} from './vault-color-zone.js';

test('vault rows select artwork from the same canonical color as the detail panels', () => {
  for (const card of [
    {game: 'Pokémon', category: 'Pokémon', pokemonTypes: 'Grass'},
    {game: 'Pokémon', category: 'Pokémon', pokemonTypes: 'Fire'},
    {game: 'One Piece', colorElements: ['Blue']}
  ]) {
    const zone = vaultColorZone(vaultCanonicalColor(card));
    assert.ok(zone);
    assert.match(listRow(card), new RegExp(`data-vault-zone="${zone}"`));
  }
  assert.match(listRow({game: 'Unrecognized game'}), /data-vault-zone=""/);
});
import {readFileSync, existsSync} from 'node:fs';
import {vaultColorZoneNames} from './vault-color-zone.js';

test('each color zone has a day and night artwork referenced by compact-row styles', () => {
  const css = readFileSync('src/styles/vault-row-zones.css', 'utf8');
  vaultColorZoneNames.forEach((name, index) => {
    const number = String(index + 1).padStart(2, '0');
    for (const theme of ['day', 'night']) {
      const file = `${number}-${name}-${theme}.webp`;
      assert.ok(existsSync(`public/assets/vault-background/row-zones/${file}`), file);
      assert.ok(css.includes(file), `${file} is not mapped in CSS`);
    }
  });
});
