import {normalizeGameName} from './card-games.js';
import {vaultBackground} from './vault-background.js';

const normalize = value => String(value || '').toLowerCase().trim();
const pokemonBackgrounds = new Set(['grass', 'fire', 'water', 'lightning', 'psychic', 'fighting', 'darkness', 'metal', 'dragon', 'fairy', 'colorless', 'item', 'pokemon-tool', 'supporter', 'stadium', 'basic-energy', 'special-energy', 'unknown']);
const groups = {
  'generic-fantasy': ['Disney Lorcana', 'Cardfight!! Vanguard', 'Flesh and Blood', 'Riftbound: League of Legends'],
  'generic-sea': ['One Piece'],
  'generic-action': ['Dragon Ball Super: Fusion World', 'Naruto', 'My Hero Academia'],
  'generic-scifi': ['Gundam', 'Star Wars: Unlimited'],
  'generic-nature': ['Digimon']
};

export function certificateBackground(card = {}) {
  const game = normalizeGameName(card.game || '');
  const colors = (Array.isArray(card.colorElements) ? card.colorElements : []).map(normalize);
  const detail = normalize([card.category, card.subtypeDetail, card.cardTypeLabel].filter(Boolean).join(' '));
  if (!game || ['pokemon', 'pokémon'].includes(normalize(game))) return pokemonBackgrounds.has(card.backgroundType) ? card.backgroundType : vaultBackground(card);
  if (game === 'One Piece') {
    const color = colors.find(value => ['red', 'green', 'blue', 'purple', 'black', 'yellow'].includes(value));
    return color ? `onepiece-${color}` : 'generic-sea';
  }
  if (game === 'Yu-Gi-Oh!') {
    if (/\bspell\b/.test(detail)) return 'yugioh-origami-spell';
    if (/\btrap\b/.test(detail)) return 'yugioh-origami-trap';
    const attribute = colors.find(value => ['dark', 'light', 'earth', 'water', 'fire', 'wind', 'divine'].includes(value));
    if (attribute) return `yugioh-origami-${attribute}`;
    return /\bmonster\b/.test(detail) ? 'yugioh-monster' : 'generic-fantasy';
  }
  if (game === 'Magic: The Gathering') {
    if (colors.length > 1) return 'magic-multicolor';
    const color = colors.find(value => ['white', 'blue', 'black', 'red', 'green'].includes(value));
    return color ? `magic-${color}` : 'generic-fantasy';
  }
  return Object.entries(groups).find(([, games]) => games.includes(game))?.[0] || 'generic-universal';
}

