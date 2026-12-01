import test from 'node:test';
import assert from 'node:assert/strict';
import {vaultColorZone, vaultColorZoneNames} from './vault-color-zone.js';

test('classifies neutral, brown and saturated colors consistently', () => {
  assert.equal(vaultColorZone('#000000'), 1);
  assert.equal(vaultColorZone('#808080'), 2);
  assert.equal(vaultColorZone('#FFFFFF'), 3);
  assert.equal(vaultColorZone('#804000'), 4);
  assert.equal(vaultColorZone('#FF0000'), 5);
  assert.equal(vaultColorZone('#00FF00'), 12);
  assert.equal(vaultColorZone('#0000FF'), 18);
  assert.equal(vaultColorZone('#ff0000'), vaultColorZone('#FF0000'));
});

test('rejects malformed colors and classifies a representative RGB grid', () => {
  for (const value of ['', '#fff', 'red', '#1234567', null]) assert.equal(vaultColorZone(value), null);
  for (let r = 0; r < 256; r += 17) for (let g = 0; g < 256; g += 17) for (let b = 0; b < 256; b += 17) {
    const color = `#${[r, g, b].map(v => v.toString(16).padStart(2, '0')).join('')}`;
    const zone = vaultColorZone(color);
    assert.ok(Number.isInteger(zone) && zone >= 1 && zone <= 24, color);
  }
});

test('all 24 named zones are reachable', () => {
  assert.equal(vaultColorZoneNames.length, 24);
  assert.equal(new Set(vaultColorZoneNames).size, 24);
  const seen = new Set();
  for (let r = 0; r < 256; r += 17) for (let g = 0; g < 256; g += 17) for (let b = 0; b < 256; b += 17) {
    seen.add(vaultColorZone(`#${[r, g, b].map(v => v.toString(16).padStart(2, '0')).join('')}`));
  }
  assert.deepEqual([...seen].sort((a, b) => a - b), Array.from({length: 24}, (_, index) => index + 1));
});
