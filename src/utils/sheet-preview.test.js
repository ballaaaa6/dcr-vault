import test from 'node:test';
import assert from 'node:assert/strict';
import {sheetPreviewSide} from '../components/sheet-preview.js';

test('preview matches the portrait print slots and mirrors the back', () => {
  const labels = Array.from({length: 11}, (_, index) => ({cert: String(index), frontSvg: '<svg/>', backSvg: '<svg/>'}));
  const front = sheetPreviewSide(labels, 'front', 1, 'background');
  const back = sheetPreviewSide(labels, 'back', 1, 'background');
  assert.match(front, /viewBox="0 0 210 297"/);
  assert.match(front, /data-label-index="0"[^]*?translate\(25 8\.5\) rotate\(90\)/);
  assert.match(back, /data-label-index="0"[^]*?translate\(205 8\.5\) rotate\(90\)/);
  assert.match(front, /data-label-index="10"[^]*?translate\(25 78\.5\) rotate\(90\)/);
});
