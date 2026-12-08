import assert from 'node:assert/strict';
import {test} from 'node:test';
import {catalogImageUrl} from './catalog-image.js';

test('proxies CORP-restricted Bandai image hosts through /api/catalog/image', () => {
  const op = 'https://en.onepiece-cardgame.com/images/cardlist/card/OP18-001.png?261124';
  assert.equal(catalogImageUrl(op), `/api/catalog/image?url=${encodeURIComponent(op)}`);

  const ua = 'https://www.unionarena-tcg.com/na/images/cardlist/card/UEPR_UPD-A.png';
  assert.equal(catalogImageUrl(ua), `/api/catalog/image?url=${encodeURIComponent(ua)}`);

  const gundam = 'https://www.gundam-gcg.com/en/images/cards/card/EXB-001_p5.webp?2';
  assert.equal(catalogImageUrl(gundam), `/api/catalog/image?url=${encodeURIComponent(gundam)}`);
});

test('keeps non-CORP image hosts direct and handles empty values safely', () => {
  const pkmn = 'https://pkmncards.com/wp-content/uploads/me5-5_en_001_std.jpg';
  assert.equal(catalogImageUrl(pkmn), pkmn);
  assert.equal(catalogImageUrl(''), '');
  assert.equal(catalogImageUrl(null), '');
});
