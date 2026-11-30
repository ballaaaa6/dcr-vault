import {normalizeGameName} from './card-games.js';

const pokemonTypes = new Set(['grass', 'fire', 'water', 'lightning', 'psychic', 'fighting', 'darkness', 'metal', 'fairy', 'dragon', 'colorless']);
const trainerTypes = {'item': 'item', 'supporter': 'supporter', 'stadium': 'stadium', 'pokemon tool': 'pokemon-tool'};
const colorHues = new Map([
  ['red', 'red'], ['fire', 'fire'], ['orange', 'orange'], ['brown', 'brown'], ['gold', 'gold'], ['yellow', 'yellow'], ['lightning', 'yellow'],
  ['grass', 'grass'], ['green', 'green'], ['teal', 'teal'], ['aqua', 'aqua'], ['cyan', 'cyan'], ['water', 'water'], ['blue', 'blue'],
  ['navy', 'navy'], ['black', 'black'], ['darkness', 'black'], ['indigo', 'indigo'], ['psychic', 'purple'], ['purple', 'purple'],
  ['violet', 'violet'], ['dragon', 'purple'], ['pink', 'pink'], ['fairy', 'pink'], ['magenta', 'magenta'], ['white', 'ivory'], ['ivory', 'ivory'],
  ['silver', 'silver'], ['steel', 'silver'], ['metal', 'silver'], ['gray', 'gray'], ['grey', 'gray'], ['colorless', 'gray'], ['fighting', 'fighting'],
  ['earth', 'earth'], ['stone', 'earth'], ['wind', 'cyan'], ['cloud', 'aqua'], ['rain', 'water'], ['wood', 'grass'], ['thunder', 'yellow'],
  ['electric', 'yellow'], ['shadow', 'indigo'], ['sun', 'gold'], ['moon', 'indigo'], ['light', 'yellow'], ['divine', 'gold'], ['amber', 'gold'], ['amethyst', 'purple'],
  ['emerald', 'green'], ['ruby', 'red'], ['sapphire', 'blue'], ['fury', 'red'], ['calm', 'water'], ['mind', 'purple'],
  ['body', 'green'], ['chaos', 'orange'], ['order', 'yellow'], ['vigilance', 'blue'], ['command', 'green'], ['aggression', 'red'],
  ['cunning', 'yellow'], ['heroism', 'ivory'], ['villainy', 'black'], ['don', 'gold']
]);
const yugiohHues = [
  [/\bspell\b/, 'green'], [/\btrap\b/, 'pink'], [/\bxyz\b/, 'black'], [/\bsynchro\b/, 'cyan'],
  [/\bfusion\b/, 'purple'], [/\britual\b/, 'violet'], [/\blink\b/, 'blue'], [/\bpendulum\b/, 'teal'],
  [/\btoken\b/, 'gray'], [/\beffect\b/, 'orange'], [/\bnormal\b/, 'gold']
];

function normalize(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function hash(value) {
  let result = 2166136261;
  for (const character of normalize(value)) {
    result ^= character.charCodeAt(0);
    result = Math.imul(result, 16777619);
  }
  return result >>> 0;
}

function knownHue(value) {
  const words = normalize(value).match(/[a-z]+/g) || [];
  return colorHues.get(normalize(value)) ?? words.map(word => colorHues.get(word)).find(Boolean);
}

function typeHue(game, type) {
  const key = normalize(type) || normalize(game);
  if (normalize(game).replace(/[^a-z0-9]+/g, '') === 'yugioh') {
    const match = yugiohHues.find(([pattern]) => pattern.test(key));
    if (match) return `var(--vault-game-hue-${match[1]})`;
  }
  const semantic = knownHue(key);
  if (semantic) return `calc(var(--vault-game-hue-${semantic}) + ${hash(normalizeGameName(game) || game) % 15})`;
  return hash(`${normalizeGameName(game) || game}|${key}`) % 360;
}

function gameColorHues(card) {
  const game = normalizeGameName(card.game || '');
  if (!game || normalize(game) === 'pokemon') return [];
  const printedColors = Array.isArray(card.colorElements) ? card.colorElements : [];
  const cardType = [card.category, card.subtypeDetail].filter(Boolean).map(normalize).join(' ');
  if (normalize(game).replace(/[^a-z0-9]+/g, '') === 'yugioh') {
    const type = yugiohHues.find(([pattern]) => pattern.test(cardType));
    if (type) return [`var(--vault-game-hue-${type[1]})`];
  }
  if (printedColors.length) return [...new Set(printedColors.slice(0, 2).map(color => typeHue(game, color)))];
  if (cardType) return [typeHue(game, cardType)];
  return [typeHue(game, card.cardTypeLabel || game)];
}

export function vaultBackgroundStyle(card = {}) {
  const hues = gameColorHues(card);
  if (!hues.length) return '';
  const game = normalizeGameName(card.game || '') || card.game;
  const colors = Array.isArray(card.colorElements) ? card.colorElements : [];
  const classification = [...colors, card.category, card.subtypeDetail].filter(Boolean).join('|') || card.cardTypeLabel || game;
  return `--vault-game-hue:${hues[0]};--vault-game-hue-secondary:${hues[1] ?? hues[0]};--vault-game-shade:${hash(`${game}|${classification}`) % 6}`;
}

export function vaultBackground(card = {}) {
  if (card.game && normalize(card.game) !== 'pokemon' && normalize(card.game) !== 'pokemon tcg') return 'unknown';
  const category = normalize(card.category);
  if (category === 'pokemon') {
    const type = normalize(card.colorElements?.[0] || String(card.pokemonTypes || '').split(',')[0]);
    return pokemonTypes.has(type) ? type : 'unknown';
  }
  if (category === 'trainer') return trainerTypes[normalize(card.subtypeDetail || card.trainerType)] || 'unknown';
  if (category === 'energy') {
    const kind = normalize(card.subtypeDetail || card.energyKind);
    return kind === 'basic' || kind === 'special' ? `${kind}-energy` : 'unknown';
  }
  return 'unknown';
}

const preloadedBackgrounds = new Map();

export function preloadSelectedBackgrounds(cards) {
  if (typeof Image === 'undefined') return;
  for (const type of new Set(cards.map(vaultBackground))) {
    if (preloadedBackgrounds.has(type)) continue;
    const image = new Image();
    image.onerror = () => preloadedBackgrounds.delete(type);
    image.src = `/assets/vault-background/short/${type}.webp`;
    preloadedBackgrounds.set(type, image);
  }
}
