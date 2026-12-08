import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveHoloEffect, resolveRarityTier} from './card-holo-rarity.js';

const EXPECTED_CASES = [
  ['Common', 'none', 'Matte Glare', 'common'],
  ['UC', 'none', 'Matte Glare', 'common'],
  ['Basic Land', 'none', 'Matte Glare', 'common'],
  ['N', 'none', 'Matte Glare', 'common'],
  ['R', 'regular-holo', 'Regular Holo', 'rare'],
  ['Holo Rare', 'regular-holo', 'Regular Holo', 'rare'],
  ['Leader', 'regular-holo', 'Regular Holo', 'rare'],
  ['L', 'regular-holo', 'Regular Holo', 'rare'],
  ['Reverse Holo', 'reverse-holo', 'Reverse Holo', 'rare'],
  ['Parallel', 'reverse-holo', 'Reverse Holo', 'rare'],
  ['P', 'reverse-holo', 'Reverse Holo', 'rare'],
  ['Foil', 'reverse-holo', 'Reverse Holo', 'rare'],
  ['Promo', 'cosmos-holo', 'Cosmos Holo', 'promo'],
  ['PR', 'cosmos-holo', 'Cosmos Holo', 'promo'],
  ['Galaxy', 'cosmos-holo', 'Cosmos Holo', 'promo'],
  ['RR', 'v-regular', 'Super Rare Foil', 'super'],
  ['Double Rare', 'v-regular', 'Super Rare Foil', 'super'],
  ['SR', 'v-regular', 'Super Rare Foil', 'super'],
  ['V', 'v-regular', 'Super Rare Foil', 'super'],
  ['AR', 'v-full-art', 'Full Art Etched', 'super'],
  ['IR', 'v-full-art', 'Full Art Etched', 'super'],
  ['Illustration Rare', 'v-full-art', 'Full Art Etched', 'super'],
  ['Alt Art', 'v-full-art', 'Full Art Etched', 'super'],
  ['Trainer Full Art', 'trainer-full-art', 'Trainer Full Art', 'super'],
  ['RRR', 'vmax', 'Special Art Holo', 'secret'],
  ['VMAX', 'vmax', 'Special Art Holo', 'secret'],
  ['VSTAR', 'v-star', 'VSTAR Holo', 'secret'],
  ['SAR', 'vmax', 'Special Art Holo', 'secret'],
  ['Special Art Rare', 'vmax', 'Special Art Holo', 'secret'],
  ['Radiant', 'radiant', 'Radiant Sparkle', 'secret'],
  ['SSR', 'shiny-rare', 'Shiny Rare Foil', 'secret'],
  ['Shiny Rare', 'shiny-rare', 'Shiny Rare Foil', 'secret'],
  ['Amazing Rare', 'amazing-rare', 'Amazing Rare', 'secret'],
  ['HR', 'rainbow-holo', 'Rainbow Prism', 'secret'],
  ['Hyper Rare', 'rainbow-holo', 'Rainbow Prism', 'secret'],
  ['Manga Rare', 'rainbow-alt', 'Rainbow Alt Art', 'secret'],
  ['Treasure Rare', 'rainbow-alt', 'Rainbow Alt Art', 'secret'],
  ['UR', 'secret-gold', 'Secret Gold Foil', 'secret'],
  ['SEC', 'secret-gold', 'Secret Gold Foil', 'secret'],
  ['Secret Rare', 'secret-gold', 'Secret Gold Foil', 'secret'],
  ['Gold Rare', 'secret-gold', 'Secret Gold Foil', 'secret'],
  ['Ghost Rare', 'secret-gold', 'Secret Gold Foil', 'secret'],
  ['Starlight Rare', 'secret-gold', 'Secret Gold Foil', 'secret']
];

test('resolveHoloEffect maps all 15 holo categories and tiers', () => {
  for (const [rarity, effect, label, tier] of EXPECTED_CASES) {
    assert.deepEqual(resolveHoloEffect({rarity}), {effect, label, tier}, `Failed for ${rarity}`);
    assert.equal(resolveRarityTier({rarity}), tier, `Tier failed for ${rarity}`);
  }
});

test('handles One Piece star marks, rarity_en, and card_type fallbacks', () => {
  assert.equal(resolveHoloEffect({rarity: 'SR★'}).effect, 'v-regular');
  assert.equal(resolveHoloEffect({rarity: 'SEC★★'}).effect, 'secret-gold');
  assert.equal(resolveHoloEffect({rarity: 'R★'}).effect, 'regular-holo');
  assert.equal(resolveHoloEffect({rarity: 'Promo★'}).effect, 'cosmos-holo');
  assert.equal(resolveHoloEffect({rarity: 'コモン', rarity_en: 'Common'}).effect, 'none');
  assert.equal(resolveHoloEffect({rarity: '', card_type: 'Leader'}).effect, 'regular-holo');
});

test('handles null, undefined, and unknown rarities safely', () => {
  const fallback = {effect: 'none', label: 'Matte Glare', tier: 'common'};
  assert.deepEqual(resolveHoloEffect(null), fallback);
  assert.deepEqual(resolveHoloEffect(undefined), fallback);
  assert.deepEqual(resolveHoloEffect({}), fallback);
  assert.deepEqual(resolveHoloEffect({rarity: 'Custom Unknown'}), fallback);
  assert.equal(resolveRarityTier(null), 'common');
});
