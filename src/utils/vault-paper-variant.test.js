import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {test} from 'node:test';
import {listRow} from '../components/card-item.js';
import {vaultPaperVariant} from './vault-paper-variant.js';

test('each card consistently selects one of five designs in its color zone', () => {
  const card = {id: 'card-123', game: 'Pokémon', category: 'Pokémon', pokemonTypes: 'Water'};
  const variant = vaultPaperVariant(card.id);
  assert.ok(variant >= 1 && variant <= 5);
  assert.equal(vaultPaperVariant(card.id), variant);
  assert.match(listRow(card), new RegExp(`data-vault-paper-variant="${variant}"`));
  assert.match(listRow({id: 'unknown', game: 'Unrecognized game'}), /data-vault-paper-variant=""/);
  assert.equal(new Set(Array.from({length: 50}, (_, i) => vaultPaperVariant(String(i)))).size, 5);
});

test('all 24 zones provide five mapped paper backgrounds', () => {
  const css = readFileSync('src/styles/vault-paper-zones.css', 'utf8');
  for (let zone = 1; zone <= 24; zone++) {
    for (let variant = 1; variant <= 5; variant++) {
      const file = `${String(zone).padStart(2, '0')}-${variant}.webp`;
      assert.ok(existsSync(`public/assets/vault-background/paper-zones/${file}`), file);
      assert.ok(css.includes(`data-vault-zone="${zone}"][data-vault-paper-variant="${variant}"]`));
      assert.ok(css.includes(file));
    }
  }
});
