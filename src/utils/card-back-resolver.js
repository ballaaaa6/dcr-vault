import { normalizeGameName } from './card-games.js';

const CARD_BACK_BASE = '/assets/card-backs';

const DEFAULT_BACK = {
  src: `${CARD_BACK_BASE}/dcr-default.webp`,
  label: 'DCR Registry Back',
  isFallback: true,
};

const JAPANESE_LANGS = new Set(['ja', 'jp', 'japanese']);
const OCG_LANGS = new Set([
  'ja', 'jp', 'ko', 'zh', 'zh-tw', 'zh-cn', 'zht', 'zhs', 'tc', 'sc', 'ae',
  'japanese', 'korean', 'chinese', 'chinese (traditional)', 'chinese (simplified)',
  'asian english', 'asian-english',
]);
const POKEMON_OLD_SET_PATTERN = /\b(classic|base|neo|vs|jungle|fossil|gym|rocket|vending|southern islands|intro pack|quick starter)\b/i;

const GAME_BACK_ENTRIES = [
  ['magic the gathering', 'magic-the-gathering', 'Magic: The Gathering Back'],
  ['disney lorcana', 'disney-lorcana', 'Disney Lorcana Back'],
  ['cardfight vanguard', 'cardfight-vanguard', 'Cardfight!! Vanguard Back'],
  ['dragon ball super fusion world', 'dbs-fusion-world', 'Dragon Ball Super: Fusion World Back'],
  ['digimon', 'digimon', 'Digimon Back'],
  ['union arena', 'union-arena', 'Union Arena Back'],
  ['weiss schwarz', 'weiss-schwarz', 'Weiss Schwarz Back'],
  ['flesh and blood', 'flesh-and-blood', 'Flesh and Blood Back'],
  ['star wars unlimited', 'star-wars-unlimited', 'Star Wars: Unlimited Back'],
  ['riftbound league of legends', 'riftbound', 'Riftbound: League of Legends Back'],
  ['gundam', 'gundam', 'Gundam Back'],
  ['shadowverse evolve', 'shadowverse-evolve', 'Shadowverse: Evolve Back'],
  ['battle spirits', 'battle-spirits', 'Battle Spirits Back'],
  ['hololive', 'hololive', 'hololive Back'],
  ['cookierun braverse', 'cookierun-braverse', 'CookieRun: Braverse Back'],
  ['duel masters', 'duel-masters', 'Duel Masters Back'],
  ['grand archive', 'grand-archive', 'Grand Archive Back'],
  ['dragon ball super masters', 'dbs-masters', 'Dragon Ball Super: Masters Back'],
  ['final fantasy', 'final-fantasy', 'Final Fantasy Back'],
  ['altered', 'altered', 'Altered Back'],
  ['sorcery contested realm', 'sorcery', 'Sorcery: Contested Realm Back'],
  ['case closed', 'case-closed', 'Case Closed Back'],
  ['ultraman', 'ultraman', 'Ultraman Back'],
  ['weiss schwarz blau', 'weiss-schwarz-blau', 'Weiss Schwarz Blau Back'],
  ['wixoss', 'wixoss', 'WIXOSS Back'],
  ['universus', 'universus', 'UniVersus Back'],
  ['force of will', 'force-of-will', 'Force Of Will Back'],
  ['elestrals', 'elestrals', 'Elestrals Back'],
  ['battle spirits saga', 'battle-spirits-saga', 'Battle Spirits Saga Back'],
  ['future card buddyfight', 'future-card-buddyfight', 'Future Card Buddyfight Back'],
  ['godzilla', 'godzilla', 'Godzilla Back'],
];

const GAME_BACK_MAP = new Map(
  GAME_BACK_ENTRIES.map(([key, slug, label]) => [
    key,
    { src: `${CARD_BACK_BASE}/${slug}.webp`, label, isFallback: false },
  ]),
);

function normalizeKey(value) {
  return String(value || '')
    .replaceAll('ß', 'ss')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function normalizeLang(card) {
  return String(card?.language ?? card?.lang ?? '').trim().toLowerCase();
}

function parseCardYear(card) {
  const raw = card?.year ?? card?.release_year ?? '';
  const match = String(raw).match(/\b(19\d{2}|20\d{2})\b/);
  return match ? Number(match[1]) : null;
}

function resolvePokemonBack(card) {
  const lang = normalizeLang(card);
  if (!JAPANESE_LANGS.has(lang)) {
    return {
      src: `${CARD_BACK_BASE}/pokemon-intl.webp`,
      label: 'Pokémon International Back',
      isFallback: false,
    };
  }
  const year = parseCardYear(card);
  const setText = String(card?.set ?? card?.set_name ?? card?.set_code ?? card?.expansion ?? '').trim();
  const isOldByYear = year !== null && year <= 2001;
  const isOldBySet = year === null && POKEMON_OLD_SET_PATTERN.test(setText);
  if (isOldByYear || isOldBySet) {
    return {
      src: `${CARD_BACK_BASE}/pokemon-jp-old.webp`,
      label: 'Pokémon JP Old Back (1996–2001)',
      isFallback: false,
    };
  }
  return {
    src: `${CARD_BACK_BASE}/pokemon-jp-modern.webp`,
    label: 'Pokémon JP Back',
    isFallback: false,
  };
}

function resolveOnePieceBack(card) {
  const typeText = `${card?.card_type ?? ''} ${card?.subtype ?? ''} ${card?.variant ?? ''}`.toLowerCase();
  if (/\bdon!*\b/i.test(typeText) || typeText.includes('don!!')) {
    return {
      src: `${CARD_BACK_BASE}/one-piece-don.webp`,
      label: 'One Piece DON!! Back',
      isFallback: false,
    };
  }
  if (/\bleader\b/i.test(typeText)) {
    return {
      src: `${CARD_BACK_BASE}/one-piece-leader.webp`,
      label: 'One Piece Leader Back',
      isFallback: false,
    };
  }
  return {
    src: `${CARD_BACK_BASE}/one-piece-normal.webp`,
    label: 'One Piece Standard Back',
    isFallback: false,
  };
}

function resolveYugiohBack(card) {
  const lang = normalizeLang(card);
  if (OCG_LANGS.has(lang)) {
    return {
      src: `${CARD_BACK_BASE}/yugioh-ocg.webp`,
      label: 'Yu-Gi-Oh! OCG Back',
      isFallback: false,
    };
  }
  return {
    src: `${CARD_BACK_BASE}/yugioh-tcg.webp`,
    label: 'Yu-Gi-Oh! TCG Back',
    isFallback: false,
  };
}

export function resolveCardBack(card) {
  if (!card || typeof card !== 'object') return { ...DEFAULT_BACK };
  const canonical = normalizeGameName(card.game);
  const key = normalizeKey(canonical || card.game);
  if (!key) return { ...DEFAULT_BACK };

  if (key === 'pokemon') return resolvePokemonBack(card);
  if (key === 'one piece') return resolveOnePieceBack(card);
  if (key === 'yu gi oh' || key === 'yu gi oh rush duel') return resolveYugiohBack(card);

  const match = GAME_BACK_MAP.get(key);
  return match ? { ...match } : { ...DEFAULT_BACK };
}
