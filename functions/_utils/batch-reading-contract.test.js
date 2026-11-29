import assert from 'node:assert/strict';
import {test} from 'node:test';
import {BATCH_READING_PROMPT, BATCH_READING_SCHEMA, mapBatchReadings} from './batch-reading-contract.js';
const empty = {game:'', language:'', set_name:'', release_year:'', has_first_edition:false, card_number:'', name:'', rarity:'', category:'', color_element:[], subtype_detail:'', inferred_fields:[]};

test('maps results by ID rather than returned order', () => {
  const result = mapBatchReadings(['a', 'b'], {cards: [{...empty, card_id: 'b', name: 'Second'}, {...empty, card_id: 'a', name: 'First'}]});
  assert.equal(result.get('a').fields.name, 'First');
  assert.equal(result.get('b').fields.name, 'Second');
});

test('rejects missing, duplicate or foreign IDs without guessing', () => {
  for (const cards of [[{card_id: 'a'}], [{card_id: 'a'}, {card_id: 'a'}], [{card_id: 'a'}, {card_id: 'c'}]]) {
    assert.equal(mapBatchReadings(['a', 'b'], {cards}), null);
  }
  assert.equal(mapBatchReadings(['a', 'a'], {cards: []}), null);
});

test('retains an unreadable item independently and preserves the existing reading fields', () => {
  const result = mapBatchReadings(['a', 'b'], {cards: [{...empty, card_id: 'a'}, {...empty, card_id: 'b', name: 'Pikachu', card_number: '025/165'}]});
  assert.equal(result.get('a').fields, null);
  assert.equal(result.get('b').fields.cardNumber, '025/165');
  assert.ok(BATCH_READING_SCHEMA.properties.cards.items.required.includes('has_first_edition'));
  assert.match(BATCH_READING_PROMPT, /do not use a different card's text/);
});

test('rejects unexpected field types and missing required fields', () => {
  assert.equal(mapBatchReadings(['a'], {cards: [{...empty, card_id: 'a', color_element: 'red'}]}), null);
  assert.equal(mapBatchReadings(['a'], {cards: [{card_id: 'a', name: 'Pikachu'}]}), null);
});
