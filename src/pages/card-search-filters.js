export const SEARCH_QUERY_FIELDS = ['q', 'game', 'language', 'set', 'number', 'rarity', 'card_type', 'subtype'];

export const DEPENDENT_FILTER_MAP = {
  game: ['language', 'set', 'rarity', 'card_type', 'subtype'],
  language: ['set', 'rarity', 'card_type', 'subtype'],
  set: ['rarity', 'card_type', 'subtype'],
  card_type: ['subtype'],
};

export const normalizeFilterText = value =>
  String(value || '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();

export const POPULAR_GAME_ORDER = [
  'Pokémon',
  'One Piece',
  'Magic: The Gathering',
  'Yu-Gi-Oh!',
  'Disney Lorcana',
  'Cardfight!! Vanguard',
  'Dragon Ball Super: Fusion World',
  'Digimon',
  'Union Arena',
  'Weiss Schwarz',
  'Flesh and Blood',
  'Star Wars: Unlimited',
  'Riftbound: League of Legends',
  'Gundam',
  'Shadowverse: Evolve',
  'Battle Spirits',
  'hololive',
  'CookieRun: Braverse',
  'Duel Masters',
  'Grand Archive',
  'Dragon Ball Super: Masters',
  'Final Fantasy',
  'Altered',
  'Sorcery: Contested Realm',
  'Case Closed',
  'Ultraman',
  'Yu-Gi-Oh! Rush Duel',
  'Weiss Schwarz Blau',
  'WIXOSS',
  'UniVersus',
  'Force Of Will',
  'Elestrals',
  'Battle Spirits Saga',
  'Future Card Buddyfight',
  'Godzilla',
];

const POPULAR_GAME_RANK = new Map(
  POPULAR_GAME_ORDER.map((name, index) => [normalizeFilterText(name), index]),
);

export function sortGameOptions(games = []) {
  return [...games].sort((left, right) => {
    const leftKey = normalizeFilterText(left);
    const rightKey = normalizeFilterText(right);
    const leftRank = POPULAR_GAME_RANK.has(leftKey) ? POPULAR_GAME_RANK.get(leftKey) : Infinity;
    const rightRank = POPULAR_GAME_RANK.has(rightKey) ? POPULAR_GAME_RANK.get(rightKey) : Infinity;
    if (leftRank !== rightRank) return leftRank - rightRank;
    return leftKey.localeCompare(rightKey, 'en');
  });
}

export function resolveFilterChoices(data = {}, field, selectedCardType = '', query = '') {
  const map = data.subtypes_by_type || {};
  const subtypeValues = selectedCardType && Array.isArray(map[selectedCardType])
    ? map[selectedCardType]
    : (data.subtypes || []);
  const listMap = {
    game: sortGameOptions(data.games || []),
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
