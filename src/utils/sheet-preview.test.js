import test from 'node:test';
import assert from 'node:assert/strict';
import {sheetPreviewSide} from '../components/sheet-preview.js';

test('landscape preview rotates the print slots and mirrors the back', () => {
  const labels = Array.from({length: 11}, (_, index) => ({cert: String(index), frontSvg: '<svg/>', backSvg: '<svg/>'}));
  const front = sheetPreviewSide(labels, 'front', 1, 'background');
  const back = sheetPreviewSide(labels, 'back', 1, 'background');
  assert.match(front, /viewBox="0 0 297 210"/);
  assert.match(front, /data-label-index="0"[^]*?x="8\.5" y="185"/);
  assert.match(back, /data-label-index="0"[^]*?x="8\.5" y="5"/);
  assert.match(front, /data-label-index="10"[^]*?x="78\.5" y="185"/);
});
