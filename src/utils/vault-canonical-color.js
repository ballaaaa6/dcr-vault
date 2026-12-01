import {gameVaultColors} from '../store/vault-game-colors.js';
import {pokemonVaultColors} from '../store/vault-pokemon-colors.js';
import {normalizeGameName} from './card-games.js';
import {vaultColorTokenName} from './vault-color-token.js';

const normalize = value => String(value || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase().replace(/\s+/g, ' ');
const compact = value => normalize(value).replace(/[^a-z0-9]+/g, '');

function matchKey(colors, candidate) {
  const value = normalize(candidate);
  if (Object.hasOwn(colors, value)) return value;
  const key = compact(value);
  if (!key) return null;
  const matches = Object.keys(colors).filter(name => {
    const nameKey = compact(name);
    return nameKey === key || `${nameKey}s` === key || `${key}s` === nameKey;
  });
  return matches.length === 1 ? matches[0] : null;
}

const typeBasedGames = new Set([
  '7th Sea', 'Anachronism', 'Arcadia', 'Argent Saga', 'Austin Powers', 'Babylon 5',
  'BattleTech', 'Battlestar Galactica', 'Ben 10', 'Beyblade', 'Free Realms',
  'Future Card Buddyfight', 'KeyForge', 'Luck & Logic', 'MegaMan', 'MetaX',
  'Mitos y Leyendas', 'MLB Showdown', 'Redakai', 'Shadowfist', 'Shadowrun',
  'Stargate', 'The Simpsons', 'The Wheel of Time', 'Webkinz', '24'
  , 'Age of Empires II', 'Doomtown: Reloaded', 'Godzilla', 'MetaZoo', 'Munchkin',
  'My Little Pony', 'Adventure Time Card Wars', 'Alternate Souls', 'American Idol', 'Animo'
  , 'Ben 10 Alien Force', 'Berserk', 'Berserk: Heroes', 'Blood Wars', 'Blue Dragon', 'C-23'
  , 'City of Heroes', 'Dark Age: Feudal Lords', 'Dark Eden', 'Death Note', 'Digimon D-Tector',
  'Digimon Fusion', 'Dinosaur King', 'Dragon Booster', 'Dreadnought', 'Dredd'
  , 'Dune', 'Epic Battles', 'Exodus', 'Fight Klub', 'Fullmetal Alchemist', 'Harry Potter',
  'Horus Heresy', 'Huntik', 'Initial D', 'InuYasha'
  , 'Jedi Knights', 'Knights of the Zodiac', 'Legend of the Burning Sands', 'Marvel Ultimate Battles',
  'Middle-earth', 'Monster Rancher', 'Mystical Empire', 'Rage', 'Shaman King', 'Spycraft'
  , 'Palworld', 'Grand Archive', 'Elestrals', 'Dragon Storm', 'Magi-Nation Duel',
  'On the Edge', 'Ophidian 2350', 'Sailor Moon', 'OverPower'
  , 'Mortal Kombat', 'Inazuma Eleven', 'Captain Tsubasa', 'Doctor Who: Battles in Time',
  'Doctor Who: Alien Armies', 'Dragon Ball Z', 'Buffy the Vampire Slayer'
  , 'Netrunner', 'Spellfire', 'Codename: Kids Next Door', 'Allegiance: War of Factions',
  'Angelic Layer', 'Bionicle: Quest for the Masks', 'Deadlands: Doomtown'
  , 'Case Closed', 'Conan', 'Highlander', 'Legend of the Five Rings', 'Mythos',
  'Pirates of the Caribbean', 'Star Wars', 'Afterworld'
  , '007 Spy Cards'
  , 'Bella Sara', 'Bleach', 'Bleach Soul Card Battle', 'Alice x Cross', 'Battlelords',
  'Neopets Battledome', 'Redemption', 'UniVersus', 'Doomtrooper', 'Gundam M.S. War'
  , 'Kingdom Hearts'
  , 'Ani-Mayhem', 'Alien Attax', 'Cannabeast', 'Jackie Chan Adventures'
  , 'Naruto', 'Power Rangers', 'Akora', 'Aniołowie', 'Cyberpunk', 'Star Trek',
  'BaneMaster: The Adventure', 'Chrono Clash System', 'Corunea',
  'Deadlands: Lost Colony - Showdown', 'Galactic Empires', 'Imajica',
  'LEGO Legends of Chima', 'LEGO Ninjago'
]);

const neutralFallbackGames = new Set(Object.entries(gameVaultColors)
  .filter(([, colors]) => Object.hasOwn(colors, 'neutral'))
  .map(([game]) => game));

const colorTokenByHex = new Map([
  ...Object.entries(pokemonVaultColors).map(([classification, color]) => [color, vaultColorTokenName('Pokémon', classification)]),
  ...Object.entries(gameVaultColors).flatMap(([game, colors]) => Object.entries(colors)
    .map(([classification, color]) => [color, vaultColorTokenName(game, classification)]))
]);

const galacticEmpireTypeAliases = Object.freeze({
  a: 'ability', b: 'base', c: 'crew', d: 'dragon', e: 'equipment', f: 'field',
  g: 'agenda', h: 'hazard', i: 'installation', l: 'luck', m: 'monster',
  n: 'ancient', o: 'occurrence', p: 'psy', q: 'headquarters', s: 'ship', t: 'terrain'
});

function specializedClassification(game, colors, card) {
  const details = [card.subtypeDetail, card.category, card.cardTypeLabel, card.race, card.faction].filter(Boolean);
  const combined = normalize([card.category, card.subtypeDetail, card.cardTypeLabel].filter(Boolean).join(' '));

  if (game === 'Arkna') {
    for (const candidate of [card.race, card.faction, card.colorElements?.[0], card.subtypeDetail, card.category]) {
      const classification = matchKey(colors, candidate);
      if (classification) return classification;
    }
  }

  if (game === 'Akora' && /\b(?:relic shard|stone of akora)\b/.test(combined)) return 'resource';
  if (game === 'Aniołowie' && /\bfallen angels?\b/.test(combined)) return 'demons';
  if (game === 'BaneMaster: The Adventure' && /\btraps?\b/.test(combined)) return 'obstacle';

  if (game === 'Galactic Empires') {
    for (const candidate of details) {
      const value = normalize(candidate).replace(/^(?:type|code)\s+/, '');
      const code = value.match(/^([a-ik-qst])(?:\b|$)/)?.[1];
      if (galacticEmpireTypeAliases[value] || galacticEmpireTypeAliases[code]) return galacticEmpireTypeAliases[value] || galacticEmpireTypeAliases[code];
    }
  }

  if (game === 'Imajica') {
    if (/\bcombat\b/.test(combined) && /\bmaneuver\b/.test(combined)) return 'combat maneuver';
    if (/\binfluence\b/.test(combined) && /\bmaneuver\b/.test(combined)) return 'influence maneuver';
    if (/\bally\b/.test(combined) && /\baction\b/.test(combined)) return 'ally action';
  }

  if (game === 'Corunea') {
    for (const candidate of details) {
      const direct = matchKey(colors, candidate);
      if (direct) return direct;
      const parts = normalize(candidate).split(/\s*(?:[-–—/:;,]+)\s*/).reverse();
      for (const part of parts) {
        const matches = Object.keys(colors).filter(name =>
          new RegExp(`(?:^|[^a-z0-9])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:$|[^a-z0-9])`).test(part)
        ).sort((a, b) => b.length - a.length);
        if (matches.length) return matches[0];
      }
    }
  }

  return null;
}

function matchingClassification(game, colors, card) {
  // Preserve the first recorded color as the sole color choice for multicolor cards.
  const candidates = typeBasedGames.has(game)
    ? [card.subtypeDetail, card.category]
    : card.colorElements?.length ? [card.colorElements[0]] : [card.subtypeDetail, card.category];
  for (const candidate of candidates) {
    const classification = matchKey(colors, candidate);
    if (classification) return classification;
  }
  return null;
}

function pokemonClassification(card) {
  const category = normalize(card.category);
  if (category === 'pokemon' || category === 'pokémon') {
    return normalize(card.colorElements?.[0] || String(card.pokemonTypes || '').split(',')[0]);
  }
  if (category === 'trainer') return normalize(card.subtypeDetail || card.trainerType).replace(/\s+/g, '-');
  if (category === 'energy') {
    const kind = normalize(card.subtypeDetail || card.energyKind);
    return kind === 'basic' || kind === 'special' ? `${kind}-energy` : '';
  }
  return '';
}

/** Return the assigned color, or null when no verified classification exists. */
export function vaultCanonicalColor(card = {}) {
  const game = normalizeGameName(card.game || '');
  if (normalize(game) === 'pokemon' || normalize(game) === 'pokémon' || !game) {
    return pokemonVaultColors[pokemonClassification(card)] ?? null;
  }
  const colors = gameVaultColors[game];
  if (!colors) return null;
  const specialized = specializedClassification(game, colors, card);
  if (specialized) return colors[specialized] ?? null;
  if (game === 'Yu-Gi-Oh!') {
    const type = normalize([card.category, card.subtypeDetail].filter(Boolean).join(' '));
    const classification = ['spell', 'trap', 'xyz', 'synchro', 'fusion', 'ritual', 'link', 'pendulum', 'token', 'effect', 'normal'].find(word => new RegExp(`\\b${word}\\b`).test(type));
    if (classification) return colors[classification];
  }
  const classification = matchingClassification(game, colors, card);
  if (classification) return colors[classification] ?? null;
  if (game === 'Deadlands: Lost Colony - Showdown') return colors.card;
  return neutralFallbackGames.has(game) ? colors.neutral ?? null : null;
}

/** Return the CSS token that stores the canonical RGB value for a card. */
export function vaultCanonicalColorToken(card = {}) {
  const color = vaultCanonicalColor(card);
  return color ? colorTokenByHex.get(color) ?? null : null;
}
