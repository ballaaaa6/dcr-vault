import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pokemonVaultColors} from '../store/vault-pokemon-colors.js';
import {gameVaultColors} from '../store/vault-game-colors.js';
import {vaultColorTokenName} from './vault-color-token.js';
import {vaultColorZone, vaultColorZoneNames} from './vault-color-zone.js';
import {CARD_GAMES} from './card-games.js';

test('Pokémon canonical colors have unique codes and valid zones', () => {
  const colors = Object.values(pokemonVaultColors);
  assert.equal(colors.length, 17);
  assert.equal(new Set(colors).size, colors.length);
  for (const color of colors) assert.ok(vaultColorZone(color) >= 1 && vaultColorZone(color) <= 24);
  assert.equal(pokemonVaultColors.unknown, undefined);
});

test('all 199 registered games have a complete color register', () => {
  assert.equal(CARD_GAMES.length, 199);
  for (const game of CARD_GAMES) {
    const classifications = game === 'Pokémon' ? pokemonVaultColors : gameVaultColors[game];
    assert.ok(classifications && Object.keys(classifications).length > 0, game);
    assert.equal(Object.hasOwn(classifications, 'unknown'), false, game);
  }
});

test('final game color codes are globally unique valid HEX values and occupy all 24 zones', () => {
  const colors = [...Object.values(pokemonVaultColors), ...Object.values(gameVaultColors).flatMap(Object.values)];
  assert.equal(new Set(colors).size, colors.length);
  for (const color of colors) {
    assert.match(color, /^#[0-9a-f]{6}$/i);
    assert.ok(vaultColorZone(color) >= 1 && vaultColorZone(color) <= 24, color);
  }
  const occupied = new Set(colors.map(vaultColorZone));
  assert.deepEqual([...occupied].sort((a, b) => a - b), Array.from({length: 24}, (_, index) => index + 1));
});

test('every game in the palette resolves to a registered game name', () => {
  for (const game of Object.keys(gameVaultColors)) assert.ok(CARD_GAMES.includes(game), game);
});

test('named primary colors stay within their intended color zones', () => {
  const allowed = {
    red: [5, 24], ruby: [5, 24], fire: [5, 6, 24],
    green: [11, 12, 13], blue: [15, 16, 17, 18],
    yellow: [9, 10, 11], purple: [19, 20, 21],
    black: [1], white: [3], gray: [2], colorless: [2, 3], neutral: [2, 3]
  };
  for (const [game, colors] of Object.entries(gameVaultColors)) {
    for (const [name, color] of Object.entries(colors)) {
      if (allowed[name]) assert.ok(allowed[name].includes(vaultColorZone(color)), `${game} ${name} ${color}`);
    }
  }
});

test('tokens.css contains the exact RGB value for every registered HEX', () => {
  const css = readFileSync(new URL('../styles/tokens.css', import.meta.url), 'utf8');
  assert.doesNotMatch(css, /--vault-tint-unknown:/);
  const declarations = new Map([...css.matchAll(/(--vault-[a-z0-9-]+):\s*(\d+\s+\d+\s+\d+);/g)]
    .map(([, token, value]) => [token, value]));
  const entries = [
    ...Object.entries(pokemonVaultColors).map(([classification, color]) => ['Pokémon', classification, color]),
    ...Object.entries(gameVaultColors).flatMap(([game, colors]) => Object.entries(colors).map(([classification, color]) => [game, classification, color]))
  ];
  const names = entries.map(([game, classification]) => vaultColorTokenName(game, classification));
  assert.equal(new Set(names).size, names.length);
  for (const [game, classification, color] of entries) {
    const expected = [1, 3, 5].map(index => parseInt(color.slice(index, index + 2), 16)).join(' ');
    const token = vaultColorTokenName(game, classification);
    assert.equal(declarations.get(token), expected, `${game}/${classification}: ${token}`);
  }
});
