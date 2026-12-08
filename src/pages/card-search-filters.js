export const SEARCH_QUERY_FIELDS = ['q', 'game', 'language', 'set', 'number', 'rarity', 'card_type', 'subtype'];

export const DEPENDENT_FILTER_MAP = {
  game: ['language', 'set', 'rarity', 'card_type', 'subtype'],
  language: ['set', 'rarity', 'card_type', 'subtype'],
  set: ['rarity', 'card_type', 'subtype'],
  card_type: ['subtype'],
};

export const normalizeFilterText = value =>
  String(value || '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();

export function resolveFilterChoices(data = {}, field, selectedCardType = '', query = '') {
  const map = data.subtypes_by_type || {};
  const subtypeValues = selectedCardType && Array.isArray(map[selectedCardType])
    ? map[selectedCardType]
    : (data.subtypes || []);
  const listMap = {
    game: data.games || [],
    language: data.languages || [],
    set: data.sets || [],
    rarity: data.rarities || [],
    card_type: data.card_types || data.variants || [],
    subtype: subtypeValues,
    number: [],
  };
  const values = listMap[field] || [];
  const term = normalizeFilterText(query);
  return term ? values.filter(option => normalizeFilterText(option).includes(term)) : values;
}

export function initialFilterValue(params, field) {
  if (field === 'card_type') return params.get('card_type') || params.get('variant') || '';
  return params.get(field) || '';
}

export function filterEmptyMessage(field) {
  if (field === 'number') return 'Type any card number to filter.';
  if (field === 'game' || field === 'language') return 'No matching options.';
  return 'Select a game first to view options.';
}
