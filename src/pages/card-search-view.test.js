import test from 'node:test';
import assert from 'node:assert/strict';
import {cardIdentityKey, renderCatalogCard} from './card-search-view.js';

test('renderCatalogCard assigns distinct inspect and card indices even when card_uid collides', () => {
  const illumise = {
    game: 'pokemon',
    game_name: 'Pokémon',
    card_uid: 'en:me5-5-4',
    lang: 'en',
    name: 'Illumise',
    card_no: '004',
    set_display: '[30C]-30th Celebration',
    rarity: 'Common',
    year: '2026',
  };
  const charizard = {
    game: 'pokemon',
    game_name: 'Pokémon',
    card_uid: 'en:me5-5-4',
    lang: 'en',
    name: 'Charizard',
    card_no: '4',
    set_display: '[30C]-30th Celebration',
    rarity: 'Rare Holo',
    year: '2026',
  };

  assert.equal(cardIdentityKey(illumise), cardIdentityKey(charizard));

  const html0 = renderCatalogCard(illumise, new Set(), 3);
  const html1 = renderCatalogCard(charizard, new Set(), 4);

  assert.match(html0, /data-card-index="3"/);
  assert.match(html0, /data-card-inspect="3"/);
  assert.match(html1, /data-card-index="4"/);
  assert.match(html1, /data-card-inspect="4"/);
});
