import test from 'node:test';
import assert from 'node:assert/strict';
import {vaultCanonicalColor, vaultCanonicalColorToken} from './vault-canonical-color.js';
import {vaultColorTokenName} from './vault-color-token.js';
import {gameVaultColors} from '../store/vault-game-colors.js';

test('selects explicit game colors and respects the first recorded color', () => {
  assert.equal(vaultCanonicalColor({game: 'One Piece', colorElements: ['Red', 'Blue']}), '#D93025');
  assert.equal(vaultCanonicalColor({game: 'Digimon', colorElements: ['Red']}), '#D93125');
  assert.equal(vaultCanonicalColor({game: 'Pokémon', category: 'Pokémon', pokemonTypes: 'Fire'}), '#E64C1D');
  assert.equal(vaultCanonicalColor({game: 'Pokémon', category: 'Trainer', trainerType: 'Pokemon Tool'}), '#8B5EB1');
  assert.equal(vaultCanonicalColor({game: 'Pokémon', category: 'Energy', energyKind: 'Special'}), '#A964CF');
  assert.equal(vaultCanonicalColor({game: 'Yu-Gi-Oh!', category: 'Monster', subtypeDetail: 'Fusion Monster'}), '#8D53A7');
  assert.equal(vaultCanonicalColor({game: 'Yu-Gi-Oh!', category: 'Spell', subtypeDetail: 'Ritual'}), '#339A7C');
  assert.equal(vaultCanonicalColor({game: 'Final Fantasy', colorElements: ['Ice']}), '#8FCDE2');
  assert.equal(vaultCanonicalColor({game: 'MegaMan', category: 'NetNavi'}), '#2888C5');
  assert.equal(vaultCanonicalColor({game: 'MetaX', category: 'Battle Card'}), '#2887C5');
  assert.equal(vaultCanonicalColor({game: 'Mitos y Leyendas', category: 'Talismán'}), '#974CB6');
  assert.equal(vaultCanonicalColor({game: 'MegaMan', category: 'NetNavi', colorElements: ['Blue']}), '#2888C5');
  assert.equal(vaultCanonicalColor({game: 'Star Wars: Unlimited', subtypeDetail: 'Vigilance'}), '#2871C5');
  assert.equal(vaultCanonicalColor({game: 'One Piece', colorElements: ['Red', 'Blue'], subtypeDetail: 'Blue'}), '#D93025');
  assert.equal(vaultCanonicalColor({game: 'One Piece', colorElements: ['DON!!']}), '#C99A22');
  assert.equal(vaultCanonicalColor({game: 'Berserk', category: 'Creatures'}), '#D96925');
  assert.equal(vaultCanonicalColor({game: 'Azuki', colorElements: ['Neutral']}), gameVaultColors.Azuki.neutral);
  assert.equal(vaultCanonicalColor({game: 'Cyberpunk', subtypeDetail: 'Legend'}), gameVaultColors.Cyberpunk.legend);
  assert.equal(vaultCanonicalColor({game: 'Star Trek', category: 'Time Location'}), gameVaultColors['Star Trek']['time location']);
  assert.equal(vaultCanonicalColor({game: 'Arkna', race: 'Benzyl'}), gameVaultColors.Arkna.benzyl);
  assert.equal(vaultCanonicalColor({game: 'BaneMaster: The Adventure', category: 'Obstacle'}), gameVaultColors['BaneMaster: The Adventure'].obstacle);
  assert.equal(vaultCanonicalColor({game: 'BaneMaster: The Adventure', category: 'Trap'}), gameVaultColors['BaneMaster: The Adventure'].obstacle);
  assert.equal(vaultCanonicalColor({game: 'Corunea', category: 'Defiler – Shadow Spell'}), gameVaultColors.Corunea.spell);
  assert.equal(vaultCanonicalColor({game: 'Imajica', category: 'Influence', subtypeDetail: 'Maneuver'}), gameVaultColors.Imajica['influence maneuver']);
  assert.equal(vaultCanonicalColor({game: 'Akora', category: 'Stone of Akora'}), gameVaultColors.Akora.resource);
  assert.equal(vaultCanonicalColor({game: 'Aniołowie', category: 'Fallen Angels'}), gameVaultColors['Aniołowie'].demons);
  assert.equal(vaultCanonicalColor({game: 'Galactic Empires', category: 'A'}), gameVaultColors['Galactic Empires'].ability);
  assert.equal(vaultCanonicalColor({game: 'Galactic Empires', category: 'C - Crew'}), gameVaultColors['Galactic Empires'].crew);
  assert.equal(vaultCanonicalColor({game: 'Deadlands: Lost Colony - Showdown'}), gameVaultColors['Deadlands: Lost Colony - Showdown'].card);
  assert.equal(vaultCanonicalColor({game: 'Riftbound: League of Legends', category: 'Unit'}), gameVaultColors['Riftbound: League of Legends'].neutral);
  assert.equal(vaultCanonicalColorToken({game: 'One Piece', colorElements: ['Red', 'Blue']}), '--vault-color-one-piece-red');
  assert.equal(vaultCanonicalColorToken({game: 'Pokémon', category: 'Pokémon', pokemonTypes: 'Fire'}), '--vault-tint-fire');
  assert.equal(vaultCanonicalColorToken({game: 'Akora', category: 'Stone of Akora'}), '--vault-color-akora-resource');
});

test('does not invent a color for missing or unmapped values', () => {
  assert.equal(vaultCanonicalColor({game: 'One Piece'}), null);
  assert.equal(vaultCanonicalColor({game: 'One Piece', colorElements: ['unknown']}), null);
  assert.equal(vaultCanonicalColor({game: 'One Piece', colorElements: ['unknown', 'Red'], category: 'Red'}), null);
  assert.equal(vaultCanonicalColor({game: 'Unregistered', colorElements: ['Red']}), null);
});

test('each registered classification can be resolved from its stored field', () => {
  for (const [game, colors] of Object.entries(gameVaultColors)) {
    for (const [classification, color] of Object.entries(colors)) {
      const card = {game, category: classification, colorElements: [classification]};
      assert.equal(vaultCanonicalColor(card), color, `${game}: ${classification}`);
      assert.equal(vaultCanonicalColorToken(card), vaultColorTokenName(game, classification), `${game}: ${classification} token`);
    }
  }
});
