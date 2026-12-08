import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveCardBack } from './card-back-resolver.js';
import { POPULAR_GAME_ORDER } from '../pages/card-search-filters.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '../../public');

function assertAssetExists(src) {
  assert.ok(src.startsWith('/assets/card-backs/'), `Expected /assets/card-backs/ prefix, got ${src}`);
  const fullPath = path.join(PUBLIC_DIR, src.replace(/^\//, ''));
  assert.ok(fs.existsSync(fullPath), `Missing card back asset on disk: ${fullPath}`);
  assert.ok(fs.statSync(fullPath).size > 0, `Empty card back asset: ${fullPath}`);
}

test('resolves Pokémon International, JP Old (1996–2001), and JP Modern backs', () => {
  const intl = resolveCardBack({ game: 'Pokémon', language: 'en', year: 1999 });
  assert.equal(intl.src, '/assets/card-backs/pokemon-intl.webp');
  assert.equal(intl.label, 'Pokémon International Back');
  assert.equal(intl.isFallback, false);
  assertAssetExists(intl.src);

  const jpOldYear = resolveCardBack({ game: 'Pokémon', lang: 'ja', year: 1996 });
  assert.equal(jpOldYear.src, '/assets/card-backs/pokemon-jp-old.webp');
  assert.equal(jpOldYear.label, 'Pokémon JP Old Back (1996–2001)');
  assert.equal(jpOldYear.isFallback, false);
  assertAssetExists(jpOldYear.src);

  const jpOld2001 = resolveCardBack({ game: 'Pokemon', language: 'jp', year: 2001 });
  assert.equal(jpOld2001.src, '/assets/card-backs/pokemon-jp-old.webp');

  const jpOldSet = resolveCardBack({ game: 'Pokémon', language: 'ja', set: 'Neo Genesis' });
  assert.equal(jpOldSet.src, '/assets/card-backs/pokemon-jp-old.webp');

  const jpModernYear = resolveCardBack({ game: 'Pokémon', language: 'ja', year: 2002 });
  assert.equal(jpModernYear.src, '/assets/card-backs/pokemon-jp-modern.webp');
  assert.equal(jpModernYear.label, 'Pokémon JP Back');
  assert.equal(jpModernYear.isFallback, false);
  assertAssetExists(jpModernYear.src);

  const jpModernUnknown = resolveCardBack({ game: 'Pokémon', language: 'jp', set: 'Scarlet & Violet' });
  assert.equal(jpModernUnknown.src, '/assets/card-backs/pokemon-jp-modern.webp');
});

test('resolves One Piece Normal, Leader, and DON!! card backs', () => {
  const normal = resolveCardBack({ game: 'One Piece', card_type: 'Character' });
  assert.equal(normal.src, '/assets/card-backs/one-piece-normal.webp');
  assert.equal(normal.label, 'One Piece Standard Back');
  assert.equal(normal.isFallback, false);
  assertAssetExists(normal.src);

  const leader = resolveCardBack({ game: 'One Piece', card_type: 'Leader' });
  assert.equal(leader.src, '/assets/card-backs/one-piece-leader.webp');
  assert.equal(leader.label, 'One Piece Leader Back');
  assert.equal(leader.isFallback, false);
  assertAssetExists(leader.src);

  const donType = resolveCardBack({ game: 'One Piece', card_type: 'DON!!' });
  assert.equal(donType.src, '/assets/card-backs/one-piece-don.webp');
  assert.equal(donType.label, 'One Piece DON!! Back');
  assert.equal(donType.isFallback, false);
  assertAssetExists(donType.src);

  const donSub = resolveCardBack({ game: 'One Piece', card_type: 'Resource', subtype: 'DON!!' });
  assert.equal(donSub.src, '/assets/card-backs/one-piece-don.webp');
});

test('resolves Yu-Gi-Oh! and Rush Duel OCG vs TCG backs', () => {
  for (const lang of ['ja', 'jp', 'ko', 'zh', 'tc', 'sc', 'ae']) {
    const ocg = resolveCardBack({ game: 'Yu-Gi-Oh!', language: lang });
    assert.equal(ocg.src, '/assets/card-backs/yugioh-ocg.webp');
    assert.equal(ocg.label, 'Yu-Gi-Oh! OCG Back');
    assert.equal(ocg.isFallback, false);
    assertAssetExists(ocg.src);
  }

  const rushOcg = resolveCardBack({ game: 'Yu-Gi-Oh! Rush Duel', lang: 'ja' });
  assert.equal(rushOcg.src, '/assets/card-backs/yugioh-ocg.webp');

  const tcg = resolveCardBack({ game: 'Yu-Gi-Oh!', language: 'en' });
  assert.equal(tcg.src, '/assets/card-backs/yugioh-tcg.webp');
  assert.equal(tcg.label, 'Yu-Gi-Oh! TCG Back');
  assert.equal(tcg.isFallback, false);
  assertAssetExists(tcg.src);

  const rushTcg = resolveCardBack({ game: 'Yu-Gi-Oh! Rush Duel', language: 'en' });
  assert.equal(rushTcg.src, '/assets/card-backs/yugioh-tcg.webp');
});

test('resolves all 35 major games in POPULAR_GAME_ORDER with existing disk assets', () => {
  assert.equal(POPULAR_GAME_ORDER.length, 35);
  for (const game of POPULAR_GAME_ORDER) {
    const resolved = resolveCardBack({ game });
    assert.equal(resolved.isFallback, false, `Expected non-fallback for ${game}`);
    assert.ok(resolved.label.length > 0, `Expected label for ${game}`);
    assertAssetExists(resolved.src);
  }
});

test('resolves unknown or missing games to DCR Registry fallback', () => {
  for (const card of [null, undefined, {}, { game: '' }, { game: 'Obscure Homebrew TCG' }]) {
    const fallback = resolveCardBack(card);
    assert.equal(fallback.src, '/assets/card-backs/dcr-default.webp');
    assert.equal(fallback.label, 'DCR Registry Back');
    assert.equal(fallback.isFallback, true);
    assertAssetExists(fallback.src);
  }
});
