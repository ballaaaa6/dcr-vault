const EXACT_RARITY_TIER = {
  '': 'common',
  'none': 'common',
  'c': 'common',
  'common': 'common',
  'uc': 'common',
  'u': 'common',
  'uncommon': 'common',
  'basic': 'common',
  'basic land': 'common',
  'land': 'common',
  'n': 'common',
  'normal': 'common',
  'token': 'common',
  'r': 'rare',
  'rare': 'rare',
  'holo': 'rare',
  'holo rare': 'rare',
  'rare holo': 'rare',
  'l': 'rare',
  'leader': 'rare',
  'don': 'rare',
  'don!!': 'rare',
  'reverse holo': 'rare',
  'reverse': 'rare',
  'parallel': 'rare',
  'p': 'rare',
  'foil': 'rare',
  'pr': 'promo',
  'promo': 'promo',
  'promotional': 'promo',
  'classic': 'promo',
  'galaxy': 'promo',
  'cosmos': 'promo',
  'cosmos holo': 'promo',
  'rr': 'super',
  'dr': 'super',
  'double rare': 'super',
  'ex': 'super',
  'v': 'super',
  'gx': 'super',
  'sr': 'super',
  'super rare': 'super',
  'mythic': 'super',
  'mythic rare': 'super',
  'm': 'super',
  'ar': 'super',
  'ir': 'super',
  'illustration rare': 'super',
  'art rare': 'super',
  'chr': 'super',
  'character rare': 'super',
  'full art': 'super',
  'fa': 'super',
  'alt art': 'super',
  'alternate art': 'super',
  'trainer full art': 'super',
  'supporter full art': 'super',
  'rrr': 'secret',
  'triple rare': 'secret',
  'vmax': 'secret',
  'csr': 'secret',
  'character super rare': 'secret',
  'sar': 'secret',
  'sir': 'secret',
  'special art rare': 'secret',
  'special illustration rare': 'secret',
  'sp': 'secret',
  'ace': 'secret',
  'ace spec rare': 'secret',
  'ma': 'secret',
  'mega attack rare': 'secret',
  'fur': 'secret',
  'vstar': 'secret',
  'v-star': 'secret',
  'radiant': 'secret',
  'radiant rare': 'secret',
  'shiny': 'secret',
  'shiny rare': 'secret',
  's': 'secret',
  'ssr': 'secret',
  'shiny ultra rare': 'secret',
  'amazing rare': 'secret',
  'hr': 'secret',
  'hyper rare': 'secret',
  'rainbow': 'secret',
  'rainbow rare': 'secret',
  'rainbow alt': 'secret',
  'rainbow alternate art': 'secret',
  'manga': 'secret',
  'manga rare': 'secret',
  'treasure rare': 'secret',
  'tr': 'secret',
  'ur': 'secret',
  'ultra rare': 'secret',
  'sec': 'secret',
  'secret': 'secret',
  'secret rare': 'secret',
  'gold': 'secret',
  'gold rare': 'secret',
  'ghost': 'secret',
  'ghost rare': 'secret',
  'starlight': 'secret',
  'starlight rare': 'secret',
  'mur': 'secret',
  'mega hyper rare': 'secret',
  'mega ultra rare': 'secret',
  'bwr': 'secret',
  'qcr': 'secret',
  'cr': 'secret',
  'utr': 'secret'
};

const PATTERN_RULES = [
  [/\b(secret\s*rare|ultra\s*rare|gold\s*rare|ghost\s*rare|starlight|quarter\s*century|collector'?s\s*rare|prismatic\s*secret|ultimate\s*rare)\b|\b(ur|sec|gold|ghost)\b/, 'secret'],
  [/\b(rainbow\s*alt(ernate)?|manga|treasure\s*rare|hyper\s*rare|rainbow|amazing\s*rare|shiny|radiant|v-?star)\b|\b(hr|ssr)\b/, 'secret'],
  [/\b(vmax|special\s*(art|illustration)\s*rare|character\s*super\s*rare|triple\s*rare|ace\s*spec)\b|\b(rrr|csr|sar|sir|sp)\b/, 'secret'],
  [/\b(trainer|supporter)\s*full\s*art\b/, 'super'],
  [/\b(illustration\s*rare|art\s*rare|character\s*rare|full\s*art|alt(ernate)?\s*art)\b|\b(ar|ir|chr)\b/, 'super'],
  [/\b(double\s*rare|super\s*rare|mythic\s*rare|holo\s*rare\s*v)\b|\b(rr|sr|gx|ex)\b/, 'super'],
  [/\b(promo(tional)?|black\s*star\s*promo|classic|galaxy|cosmos)\b|\bpr\b/, 'promo'],
  [/\b(reverse(\s*holo)?|parallel|foil|poke\s*ball|master\s*ball)\b/, 'rare'],
  [/\b(holo\s*rare|rare\s*holo|holo|rare|leader)\b/, 'rare'],
  [/\b(common|uncommon|basic|land|normal|token)\b/, 'common']
];

function normalizeRarity(value) {
  return String(value ?? '')
    .trim()
    .replace(/[★☆*]+$/g, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

/**
 * Resolve the rarity badge tier for a card.
 * @param {object|null|undefined} card
 * @returns {'common'|'rare'|'super'|'secret'|'promo'}
 */
export function resolveRarityTier(card) {
  const normalized = normalizeRarity(card?.rarity_en || card?.rarity || '');
  if (normalized && Object.hasOwn(EXACT_RARITY_TIER, normalized)) {
    return EXACT_RARITY_TIER[normalized];
  }
  if (normalized) {
    for (const [pattern, tier] of PATTERN_RULES) {
      if (pattern.test(normalized)) return tier;
    }
  }
  if (normalizeRarity(card?.card_type) === 'leader') return 'rare';
  return 'common';
}
