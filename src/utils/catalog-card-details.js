const STAT_LABELS = {
  hp: 'HP',
  stage: 'Stage',
  evolves_from: 'Evolves From',
  evolve_from: 'Evolves From',
  cost: 'Cost',
  cost_or_life: 'Cost / Life',
  mana_cost: 'Mana Cost',
  cmc: 'CMC',
  ink_cost: 'Ink Cost',
  inkwell: 'Inkable',
  play_cost: 'Play Cost',
  digivolve_cost: 'Digivolve Cost',
  life: 'Life',
  power: 'Power',
  toughness: 'Toughness',
  atk: 'ATK',
  attack: 'ATK',
  def: 'DEF',
  defense: 'DEF',
  defense_hp: 'Defense / HP',
  dp: 'DP',
  bp: 'BP',
  ap: 'AP',
  counter: 'Counter',
  shield: 'Shield',
  strength: 'Strength',
  willpower: 'Willpower',
  lore: 'Lore',
  loyalty: 'Loyalty',
  level: 'Level',
  rank: 'Rank',
  grade: 'Grade',
  link: 'Link',
  link_val: 'Link',
  linkval: 'Link',
  scale: 'Scale',
  pendulum_scale: 'Scale',
  soul: 'Soul',
  trigger: 'Trigger',
  critical: 'Critical',
  color: 'Color',
  colors: 'Color',
  attribute: 'Attribute',
  energy: 'Energy',
  energy_type: 'Energy',
  inkable: 'Inkable',
  weakness: 'Weakness',
  resistance: 'Resistance',
  retreat: 'Retreat',
  retreat_cost: 'Retreat',
  traits: 'Traits',
  trait: 'Traits',
  race: 'Type',
  monster_type: 'Type',
  clan: 'Clan',
  nation: 'Nation',
  archetype: 'Archetype',
  regulation: 'Regulation',
  regulation_mark: 'Regulation',
  legality: 'Legality',
};

const STAT_PRIORITY = Object.keys(STAT_LABELS);
const LEGACY_STAT_KEYS = ['hp', 'stage', 'attribute', 'level', 'power', 'cost'];

function toText(item) {
  if (item === null || item === undefined) return '';
  if (typeof item === 'boolean') return item ? 'Yes' : 'No';
  if (typeof item === 'number') return Number.isFinite(item) ? String(item) : '';
  if (typeof item === 'string') return item.trim();
  if (Array.isArray(item)) return item.map(toText).filter(Boolean).join(', ');
  if (typeof item === 'object') {
    const parts = Object.values(item).map(toText).filter(Boolean);
    return parts.join(' ');
  }
  return '';
}

function firstValue(card, ...keys) {
  if (!card) return '';
  for (const key of keys) {
    const text = toText(card[key]);
    if (text) return text;
  }
  return '';
}

function stripSetCodePrefix(setName, setCode) {
  if (!setName || !setCode) return setName;
  const escaped = setCode.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const stripped = setName.replace(new RegExp(`^\\[${escaped}\\][\\s\\-–—:]*`, 'i'), '').trim();
  return stripped || setName;
}

function resolveSetName(card, langMode) {
  const setCode = firstValue(card, 'set_code', 'setCode');
  const keys = langMode === 'en'
    ? ['set_name_en', 'setNameEn', 'set_display_en', 'setDisplayEn', 'set_name', 'setName', 'set_display', 'setDisplay']
    : ['set_name', 'setName', 'set_display', 'setDisplay', 'set_name_en', 'setNameEn', 'set_display_en', 'setDisplayEn'];
  return stripSetCodePrefix(firstValue(card, ...keys), setCode);
}

function resolveCardType(card, langMode) {
  const keys = langMode === 'en'
    ? ['card_type_en', 'cardTypeEn', 'card_category', 'card_type', 'cardType']
    : ['card_type', 'cardType', 'card_category', 'card_type_en', 'cardTypeEn'];
  return firstValue(card, ...keys);
}

function resolveDescription(card, langMode) {
  const keys = langMode === 'en'
    ? ['description_en', 'descriptionEn', 'description']
    : ['description', 'description_en', 'descriptionEn'];
  return firstValue(card, ...keys);
}

export function cardLanguageToggle(card) {
  const lang = firstValue(card, 'lang', 'language').toLowerCase();
  if (!lang || lang === 'en' || lang === 'english') return null;
  const pairs = [
    [firstValue(card, 'name'), firstValue(card, 'name_en', 'nameEn')],
    [firstValue(card, 'set_name', 'setName', 'set_display', 'setDisplay'), firstValue(card, 'set_name_en', 'setNameEn', 'set_display_en', 'setDisplayEn')],
    [firstValue(card, 'card_type', 'cardType', 'card_category'), firstValue(card, 'card_type_en', 'cardTypeEn')],
    [firstValue(card, 'rarity'), firstValue(card, 'rarity_en', 'rarityEn')],
    [firstValue(card, 'description'), firstValue(card, 'description_en', 'descriptionEn')],
  ];
  const hasDiff = pairs.some(([localVal, enVal]) => enVal && enVal !== localVal);
  if (!hasDiff) return null;
  return {localCode: lang.toUpperCase(), enCode: 'EN'};
}

export function cardHeadingMeta(card, langMode = 'local') {
  const localName = firstValue(card, 'name');
  const enName = firstValue(card, 'name_en', 'nameEn');
  const title = langMode === 'en'
    ? (enName || localName || 'Untitled Card')
    : (localName || enName || 'Untitled Card');
  const altName = langMode === 'en' ? localName : enName;
  const subtitle = altName && altName !== title ? altName : '';
  const rarity = langMode === 'en'
    ? firstValue(card, 'rarity_en', 'rarityEn', 'rarity')
    : firstValue(card, 'rarity', 'rarity_en', 'rarityEn');
  return {title, subtitle, rarity, toggle: cardLanguageToggle(card)};
}

function balanceGridSpans(items) {
  if (items.length <= 6) return items.map(item => ({...item, fullWidth: true}));
  const balanced = items.map(item => ({...item}));
  let runStart = -1;
  for (let i = 0; i <= balanced.length; i += 1) {
    const isBoundary = i === balanced.length || balanced[i].fullWidth;
    if (isBoundary && runStart !== -1) {
      if ((i - runStart) % 2 === 1) balanced[i - 1].fullWidth = true;
      runStart = -1;
    } else if (!isBoundary && runStart === -1) {
      runStart = i;
    }
  }
  return balanced;
}

export function cardOverviewItems(card, langMode = 'local') {
  const number = firstValue(card, 'card_no', 'cardNo', 'collector_no', 'collectorNo');
  const raw = [
    {label: 'Game', value: firstValue(card, 'game_name', 'gameName', 'game'), fullWidth: false},
    {label: 'Language', value: firstValue(card, 'language_name', 'languageName', 'language', 'lang'), fullWidth: false},
    {label: 'Set', value: resolveSetName(card, langMode), fullWidth: true},
    {label: 'Set Code', value: firstValue(card, 'set_code', 'setCode'), fullWidth: false},
    {label: 'Card Number', value: number ? `#${number}` : '', fullWidth: false},
    {label: 'Card Type', value: resolveCardType(card, langMode), fullWidth: false},
    {label: 'Subtype', value: firstValue(card, 'card_subtype', 'subtype_en', 'subtype', 'subtypeDetail'), fullWidth: false},
    {label: 'Release Date', value: firstValue(card, 'release_date', 'releaseDate', 'year'), fullWidth: false},
    {label: 'Artist', value: firstValue(card, 'artist', 'illustrator'), fullWidth: false},
    {label: 'Series', value: firstValue(card, 'series', 'series_en', 'series_name'), fullWidth: false},
    {label: 'Variant / Finish', value: firstValue(card, 'variant', 'finish'), fullWidth: false},
  ].filter(item => Boolean(item.value));
  return balanceGridSpans(raw);
}

export function cardDetailRows(card, langMode = 'local') {
  return cardOverviewItems(card, langMode).map(item => [item.label, item.value]);
}

function normalizeStatKey(key) {
  return String(key).replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase().replace(/[\s-]+/g, '_');
}

function formatStatLabel(normalizedKey) {
  if (STAT_LABELS[normalizedKey]) return STAT_LABELS[normalizedKey];
  return normalizedKey.split('_').filter(Boolean)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}

function parseDetailsObject(card) {
  if (!card) return {};
  if (card.details && typeof card.details === 'object' && !Array.isArray(card.details)) return card.details;
  const raw = card.details_json || card.detailsJson;
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
    } catch { /* Ignore malformed details_json. */ }
  }
  return {};
}

export function cardDetailStats(card) {
  const details = parseDetailsObject(card);
  const map = new Map();
  const addEntry = (rawKey, rawValue) => {
    const value = toText(rawValue);
    if (!value) return;
    const key = normalizeStatKey(rawKey);
    if (!key || map.has(key)) return;
    map.set(key, {key, label: formatStatLabel(key), value});
  };
  for (const [key, val] of Object.entries(details)) addEntry(key, val);
  for (const key of LEGACY_STAT_KEYS) addEntry(key, card?.[key]);
  return Array.from(map.values()).sort((a, b) => {
    const ai = STAT_PRIORITY.indexOf(a.key);
    const bi = STAT_PRIORITY.indexOf(b.key);
    if (ai !== -1 && bi !== -1) return ai - bi;
    if (ai !== -1) return -1;
    if (bi !== -1) return 1;
    return 0;
  });
}

const TEXT_KINDS = {
  ability: 'Ability',
  rule: 'Rule',
  inherited: 'Inherited',
  security: 'Security',
  trigger: 'Trigger',
  back: 'Back',
};

function parseTextSegment(segment) {
  const kindMatch = segment.match(/^\[(Ability|Rule|Inherited|Security|Trigger|Back)\]\s*(.*)$/i);
  if (kindMatch) {
    const kind = TEXT_KINDS[kindMatch[1].toLowerCase()] || kindMatch[1];
    const rest = kindMatch[2].trim();
    const named = rest.match(/^([^:\n.]{2,64}):\s*(.+)$/);
    if (named) return {kind, heading: named[1].trim(), body: named[2].trim()};
    return {kind, heading: '', body: rest};
  }
  const colonMatch = segment.match(/^((?:\[[^\]]+\]\s*)*[^:\n.]{2,64}):\s*(.+)$/);
  if (colonMatch) return {kind: '', heading: colonMatch[1].trim(), body: colonMatch[2].trim()};
  const bracketMatch = segment.match(/^(\[[^\]]+\])\s+(.+)$/);
  if (bracketMatch) {
    if (/\(\d+[+\-×x]?\)$/.test(segment)) return {kind: '', heading: segment, body: ''};
    return {kind: '', heading: bracketMatch[1].trim(), body: bracketMatch[2].trim()};
  }
  return {kind: '', heading: '', body: segment};
}

export function parseCardTextEntries(text) {
  const clean = toText(text);
  if (!clean) return [];
  const parts = clean.includes('||')
    ? clean.split(/\s*\|\|\s*/)
    : clean.split(/\r?\n+/);
  return parts.map(part => part.trim()).filter(Boolean).map(parseTextSegment);
}

export function cardDetailsPage(card, langMode = 'local') {
  const stats = cardDetailStats(card);
  const textEntries = parseCardTextEntries(resolveDescription(card, langMode));
  const flavorText = langMode === 'en'
    ? firstValue(card, 'flavor_text_en', 'flavorTextEn', 'flavor_text', 'flavorText')
    : firstValue(card, 'flavor_text', 'flavorText', 'flavor_text_en', 'flavorTextEn');
  return {
    stats,
    textEntries,
    flavorText,
    hasContent: Boolean(stats.length || textEntries.length || flavorText),
  };
}
