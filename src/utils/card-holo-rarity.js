const HOLO_EFFECTS = {
  'none': {effect: 'none', label: 'Matte Glare', tier: 'common'},
  'regular-holo': {effect: 'regular-holo', label: 'Regular Holo', tier: 'rare'},
  'reverse-holo': {effect: 'reverse-holo', label: 'Reverse Holo', tier: 'rare'},
  'cosmos-holo': {effect: 'cosmos-holo', label: 'Cosmos Holo', tier: 'promo'},
  'v-regular': {effect: 'v-regular', label: 'Super Rare Foil', tier: 'super'},
  'v-full-art': {effect: 'v-full-art', label: 'Full Art Etched', tier: 'super'},
  'trainer-full-art': {effect: 'trainer-full-art', label: 'Trainer Full Art', tier: 'super'},
  'vmax': {effect: 'vmax', label: 'Special Art Holo', tier: 'secret'},
  'v-star': {effect: 'v-star', label: 'VSTAR Holo', tier: 'secret'},
  'radiant': {effect: 'radiant', label: 'Radiant Sparkle', tier: 'secret'},
  'shiny-rare': {effect: 'shiny-rare', label: 'Shiny Rare Foil', tier: 'secret'},
  'amazing-rare': {effect: 'amazing-rare', label: 'Amazing Rare', tier: 'secret'},
  'rainbow-holo': {effect: 'rainbow-holo', label: 'Rainbow Prism', tier: 'secret'},
  'rainbow-alt': {effect: 'rainbow-alt', label: 'Rainbow Alt Art', tier: 'secret'},
  'secret-gold': {effect: 'secret-gold', label: 'Secret Gold Foil', tier: 'secret'}
};

const EXACT_RARITY_MAP = {
  '': 'none',
  'none': 'none',
  'c': 'none',
  'common': 'none',
  'uc': 'none',
  'u': 'none',
  'uncommon': 'none',
  'basic': 'none',
  'basic land': 'none',
  'land': 'none',
  'n': 'none',
  'normal': 'none',
  'token': 'none',
  'r': 'regular-holo',
  'rare': 'regular-holo',
  'holo': 'regular-holo',
  'holo rare': 'regular-holo',
  'rare holo': 'regular-holo',
  'l': 'regular-holo',
  'leader': 'regular-holo',
  'don': 'regular-holo',
  'don!!': 'regular-holo',
  'reverse holo': 'reverse-holo',
  'reverse': 'reverse-holo',
  'parallel': 'reverse-holo',
  'p': 'reverse-holo',
  'foil': 'reverse-holo',
  'pr': 'cosmos-holo',
  'promo': 'cosmos-holo',
  'promotional': 'cosmos-holo',
  'classic': 'cosmos-holo',
  'galaxy': 'cosmos-holo',
  'cosmos': 'cosmos-holo',
  'cosmos holo': 'cosmos-holo',
  'rr': 'v-regular',
  'dr': 'v-regular',
  'double rare': 'v-regular',
  'ex': 'v-regular',
  'v': 'v-regular',
  'gx': 'v-regular',
  'sr': 'v-regular',
  'super rare': 'v-regular',
  'mythic': 'v-regular',
  'mythic rare': 'v-regular',
  'm': 'v-regular',
  'ar': 'v-full-art',
  'ir': 'v-full-art',
  'illustration rare': 'v-full-art',
  'art rare': 'v-full-art',
  'chr': 'v-full-art',
  'character rare': 'v-full-art',
  'full art': 'v-full-art',
  'fa': 'v-full-art',
  'alt art': 'v-full-art',
  'alternate art': 'v-full-art',
  'trainer full art': 'trainer-full-art',
  'supporter full art': 'trainer-full-art',
  'rrr': 'vmax',
  'triple rare': 'vmax',
  'vmax': 'vmax',
  'csr': 'vmax',
  'character super rare': 'vmax',
  'sar': 'vmax',
  'sir': 'vmax',
  'special art rare': 'vmax',
  'special illustration rare': 'vmax',
  'sp': 'vmax',
  'ace': 'vmax',
  'ace spec rare': 'vmax',
  'ma': 'vmax',
  'mega attack rare': 'vmax',
  'fur': 'vmax',
  'vstar': 'v-star',
  'v-star': 'v-star',
  'radiant': 'radiant',
  'radiant rare': 'radiant',
  'shiny': 'shiny-rare',
  'shiny rare': 'shiny-rare',
  's': 'shiny-rare',
  'ssr': 'shiny-rare',
  'shiny ultra rare': 'shiny-rare',
  'amazing rare': 'amazing-rare',
  'hr': 'rainbow-holo',
  'hyper rare': 'rainbow-holo',
  'rainbow': 'rainbow-holo',
  'rainbow rare': 'rainbow-holo',
  'rainbow alt': 'rainbow-alt',
  'rainbow alternate art': 'rainbow-alt',
  'manga': 'rainbow-alt',
  'manga rare': 'rainbow-alt',
  'treasure rare': 'rainbow-alt',
  'tr': 'rainbow-alt',
  'ur': 'secret-gold',
  'ultra rare': 'secret-gold',
  'sec': 'secret-gold',
  'secret': 'secret-gold',
  'secret rare': 'secret-gold',
  'gold': 'secret-gold',
  'gold rare': 'secret-gold',
  'ghost': 'secret-gold',
  'ghost rare': 'secret-gold',
  'starlight': 'secret-gold',
  'starlight rare': 'secret-gold',
  'mur': 'secret-gold',
  'mega hyper rare': 'secret-gold',
  'mega ultra rare': 'secret-gold',
  'bwr': 'secret-gold',
  'qcr': 'secret-gold',
  'cr': 'secret-gold',
  'utr': 'secret-gold'
};

const PATTERN_RULES = [
  [/\b(secret\s*rare|ultra\s*rare|gold\s*rare|ghost\s*rare|starlight|quarter\s*century|collector'?s\s*rare|prismatic\s*secret|ultimate\s*rare)\b|\b(ur|sec|gold|ghost)\b/, 'secret-gold'],
  [/\b(rainbow\s*alt(ernate)?|manga|treasure\s*rare)\b/, 'rainbow-alt'],
  [/\b(hyper\s*rare|rainbow)\b|\bhr\b/, 'rainbow-holo'],
  [/\bamazing\s*rare\b/, 'amazing-rare'],
  [/\bshiny\b|\bssr\b/, 'shiny-rare'],
  [/\bradiant\b/, 'radiant'],
  [/\bv-?star\b/, 'v-star'],
  [/\b(vmax|special\s*(art|illustration)\s*rare|character\s*super\s*rare|triple\s*rare|ace\s*spec)\b|\b(rrr|csr|sar|sir|sp)\b/, 'vmax'],
  [/\b(trainer|supporter)\s*full\s*art\b/, 'trainer-full-art'],
  [/\b(illustration\s*rare|art\s*rare|character\s*rare|full\s*art|alt(ernate)?\s*art)\b|\b(ar|ir|chr)\b/, 'v-full-art'],
  [/\b(double\s*rare|super\s*rare|mythic\s*rare|holo\s*rare\s*v)\b|\b(rr|sr|gx|ex)\b/, 'v-regular'],
  [/\b(promo(tional)?|black\s*star\s*promo|classic|galaxy|cosmos)\b|\bpr\b/, 'cosmos-holo'],
  [/\b(reverse(\s*holo)?|parallel|foil|poke\s*ball|master\s*ball)\b/, 'reverse-holo'],
  [/\b(holo\s*rare|rare\s*holo|holo|rare|leader)\b/, 'regular-holo'],
  [/\b(common|uncommon|basic|land|normal|token)\b/, 'none']
];

function normalizeRarity(value) {
  return String(value ?? '')
    .trim()
    .replace(/[★☆*]+$/g, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function matchEffectKey(rawRarity, card) {
  const normalized = normalizeRarity(rawRarity);
  if (normalized && Object.hasOwn(EXACT_RARITY_MAP, normalized)) {
    return EXACT_RARITY_MAP[normalized];
  }
  if (normalized) {
    for (const [pattern, effectKey] of PATTERN_RULES) {
      if (pattern.test(normalized)) return effectKey;
    }
  }
  const cardType = normalizeRarity(card?.card_type);
  if (cardType === 'leader') return 'regular-holo';
  return 'none';
}

/**
 * Resolve holographic shader effect, display label, and rarity tier for a card.
 * @param {object|null|undefined} card
 * @returns {{ effect: string, label: string, tier: string }}
 */
export function resolveHoloEffect(card) {
  const rawRarity = card?.rarity_en || card?.rarity || '';
  const key = matchEffectKey(rawRarity, card);
  return {...HOLO_EFFECTS[key]};
}

/**
 * Resolve the rarity badge tier for a card.
 * @param {object|null|undefined} card
 * @returns {'common'|'rare'|'super'|'secret'|'promo'}
 */
export function resolveRarityTier(card) {
  return resolveHoloEffect(card).tier;
}
