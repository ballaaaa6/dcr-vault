import assert from 'node:assert/strict';
import {test} from 'node:test';
import {hasReadingValue} from './reading-priority.js';

test('a Gemini value replaces a prior edit only when a value was returned', () => {
  for (const value of ['Riftbound: League of Legends', '2025', ['Purple']]) assert.equal(hasReadingValue(value), true);
  for (const value of ['', '  ', [], null, undefined]) assert.equal(hasReadingValue(value), false);
});
