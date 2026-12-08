import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveRarityTier} from './card-holo-rarity.js';

const EXPECTED_TIERS = [
  ['Common', 'common'],
  ['UC', 'common'],
  ['Basic Land', 'common'],
  ['N', 'common'],
  ['R', 'rare'],
  ['Holo Rare', 'rare'],
  ['Leader', 'rare'],
  ['L', 'rare'],
  ['Reverse Holo', 'rare'],
  ['Parallel', 'rare'],
  ['P', 'rare'],
  ['Foil', 'rare'],
  ['Promo', 'promo'],
  ['PR', 'promo'],
  ['Galaxy', 'promo'],
  ['RR', 'super'],
  ['Double Rare', 'super'],
  ['SR', 'super'],
  ['V', 'super'],
  ['AR', 'super'],
  ['IR', 'super'],
  ['Illustration Rare', 'super'],
  ['Alt Art', 'super'],
  ['Trainer Full Art', 'super'],
  ['RRR', 'secret'],
  ['VMAX', 'secret'],
  ['VSTAR', 'secret'],
  ['SAR', 'secret'],
  ['Special Art Rare', 'secret'],
  ['Radiant', 'secret'],
  ['SSR', 'secret'],
  ['Shiny Rare', 'secret'],
  ['Amazing Rare', 'secret'],
  ['HR', 'secret'],
  ['Hyper Rare', 'secret'],
  ['Manga Rare', 'secret'],
  ['Treasure Rare', 'secret'],
  ['UR', 'secret'],
  ['SEC', 'secret'],
  ['Secret Rare', 'secret'],
  ['Gold Rare', 'secret'],
  ['Ghost Rare', 'secret'],
  ['Starlight Rare', 'secret']
];

test('resolveRarityTier maps all catalog rarities to badge tiers', () => {
  for (const [rarity, tier] of EXPECTED_TIERS) {
    assert.equal(resolveRarityTier({rarity}), tier, `Tier failed for ${rarity}`);
  }
});

test('handles One Piece star marks, rarity_en, and card_type fallbacks', () => {
  assert.equal(resolveRarityTier({rarity: 'SR★'}), 'super');
  assert.equal(resolveRarityTier({rarity: 'SEC★★'}), 'secret');
  assert.equal(resolveRarityTier({rarity: 'R★'}), 'rare');
  assert.equal(resolveRarityTier({rarity: 'Promo★'}), 'promo');
  assert.equal(resolveRarityTier({rarity: 'コモン', rarity_en: 'Common'}), 'common');
  assert.equal(resolveRarityTier({rarity: '', card_type: 'Leader'}), 'rare');
});

test('handles null, undefined, and unknown rarities safely', () => {
  assert.equal(resolveRarityTier(null), 'common');
  assert.equal(resolveRarityTier(undefined), 'common');
  assert.equal(resolveRarityTier({}), 'common');
  assert.equal(resolveRarityTier({rarity: 'Custom Unknown'}), 'common');
});
