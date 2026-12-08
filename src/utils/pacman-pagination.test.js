import test from 'node:test';
import assert from 'node:assert/strict';
import {pacmanPageStart, pacmanPagination} from '../components/pacman-pagination.js';

test('pagination keeps a bounded window at the beginning, middle and end', () => {
  assert.deepEqual([0, 12, 25].map(index => pacmanPageStart(26, index)), [0, 9, 19]);
  for (const index of [0, 12, 25]) {
    const markup = pacmanPagination(26, index, 'Cards', 'Card');
    assert.equal((markup.match(/class="pacman-pagination-dot"/g) || []).length, 7);
    assert.match(markup, new RegExp(`data-page-index="${index}"[^>]*aria-current="page"`));
    assert.match(markup, /data-page-end="first"/);
    assert.match(markup, /data-page-end="last"/);
  }
  assert.doesNotMatch(pacmanPagination(7), /data-page-end/);
});
