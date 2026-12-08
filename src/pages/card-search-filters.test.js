import assert from 'node:assert/strict';
import {test} from 'node:test';
import {
  DEPENDENT_FILTER_MAP,
  filterEmptyMessage,
  initialFilterValue,
  resolveFilterChoices,
  sortGameOptions,
} from './card-search-filters.js';

const pokemonFilters = {
  games: ['Pokémon', 'Yu-Gi-Oh!'],
  card_types: ['Pokémon', 'Trainer', 'Energy'],
  subtypes: ['Grass', 'Fire', 'Supporter', 'Item', 'Basic Energy', 'Special Energy'],
  subtypes_by_type: {
    Pokémon: ['Grass', 'Fire'],
    Trainer: ['Supporter', 'Item'],
    Energy: ['Basic Energy', 'Special Energy'],
  },
};

test('resolveFilterChoices scopes subtypes by selected card_type', () => {
  assert.deepEqual(resolveFilterChoices(pokemonFilters, 'card_type'), ['Pokémon', 'Trainer', 'Energy']);
  assert.deepEqual(resolveFilterChoices(pokemonFilters, 'subtype', 'Pokémon'), ['Grass', 'Fire']);
  assert.deepEqual(resolveFilterChoices(pokemonFilters, 'subtype', 'Trainer'), ['Supporter', 'Item']);
  assert.deepEqual(resolveFilterChoices(pokemonFilters, 'subtype', 'Energy', 'basic'), ['Basic Energy']);
});

test('changing card_type clears subtype in dependent filter map', () => {
  assert.deepEqual(DEPENDENT_FILTER_MAP.card_type, ['subtype']);
  assert.ok(DEPENDENT_FILTER_MAP.game.includes('card_type'));
  assert.ok(DEPENDENT_FILTER_MAP.game.includes('subtype'));
});

test('initialFilterValue supports legacy variant query parameter', () => {
  const params = new URLSearchParams('game=Pokemon&variant=Trainer');
  assert.equal(initialFilterValue(params, 'card_type'), 'Trainer');
  assert.equal(filterEmptyMessage('card_type'), 'Select a game first to view options.');
  assert.equal(filterEmptyMessage('number'), 'Type any card number to filter.');
});

test('sortGameOptions pins popular games first and sorts remaining games A-Z', () => {
  const input = [
    'Cards Against Humanity',
    'Magic: The Gathering',
    '7th Sea',
    'One Piece',
    'Pokémon',
    '24',
    'Yu-Gi-Oh!',
    'Naruto',
  ];
  assert.deepEqual(sortGameOptions(input), [
    'Pokémon',
    'One Piece',
    'Magic: The Gathering',
    'Yu-Gi-Oh!',
    '24',
    '7th Sea',
    'Cards Against Humanity',
    'Naruto',
  ]);
  assert.deepEqual(resolveFilterChoices({games: input}, 'game', '', 'one'), ['One Piece']);
});
