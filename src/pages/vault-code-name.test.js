import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultVaultCodeName, initializeVaultCodeName} from '../components/vault-code-name.js';

const date = new Date(2026, 10, 30);

test('suggests code-like names with both quantities and local date', () => {
  assert.equal(defaultVaultCodeName('50', '10', date), 'VAULT50-X10-30NOV26');
  assert.equal(defaultVaultCodeName('Unlimited', 'Unlimited', date), 'VAULT-UNLIMITED-XUNLIMITED-30NOV26');
  assert.equal(defaultVaultCodeName('', '10', date), null);
});

test('updates suggestions until the name is edited manually', () => {
  const field = value => ({value, addEventListener(_type, callback) { this.change = callback; }});
  const name = field(''), bonus = field('50'), uses = field('10');
  const form = {elements:{namedItem:() => name}, querySelector: selector => selector === '#vault-code-bonus' ? bonus : uses};
  initializeVaultCodeName(form, date);
  bonus.value = '100'; bonus.change();
  assert.equal(name.value, 'VAULT100-X10-30NOV26');
  name.value = 'MY-CODE'; name.change();
  uses.value = '50'; uses.change();
  assert.equal(name.value, 'MY-CODE');
});
