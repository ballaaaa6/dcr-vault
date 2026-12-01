import {mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync} from 'node:fs';
import {CARD_GAMES} from '../src/utils/card-games.js';
import {gameVaultColors} from '../src/store/vault-game-colors.js';
import {pokemonVaultColors} from '../src/store/vault-pokemon-colors.js';
import {vaultColorTokenName} from '../src/utils/vault-color-token.js';
import {vaultColorZone, vaultColorZoneNames} from '../src/utils/vault-color-zone.js';

const assignments = [];
const gameGroups = [];
const missingGames = [];
const occupiedZones = new Set();
const zoneCounts = Array(vaultColorZoneNames.length).fill(0);
const seenColors = new Map();
const seenTokens = new Set();

for (const game of CARD_GAMES) {
  const colors = game === 'Pokémon' ? pokemonVaultColors : gameVaultColors[game];
  if (!colors || !Object.keys(colors).length) {
    missingGames.push(game);
    continue;
  }
  const gameAssignments = [];
  for (const [classification, color] of Object.entries(colors)) {
    if (classification.toLowerCase() === 'unknown') throw new Error(`${game} cannot use an unknown classification`);
    if (!/^#[0-9a-f]{6}$/i.test(color)) throw new Error(`Invalid HEX for ${game}/${classification}: ${color}`);
    if (seenColors.has(color)) throw new Error(`Color collision: ${seenColors.get(color)} and ${game}/${classification} both use ${color}`);
    const token = vaultColorTokenName(game, classification);
    if (!token || seenTokens.has(token)) throw new Error(`Invalid or duplicate CSS token for ${game}/${classification}: ${token}`);
    seenColors.set(color, `${game}/${classification}`);
    seenTokens.add(token);
    const zone = vaultColorZone(color);
    if (!zone) throw new Error(`No RGB zone for ${game}/${classification}: ${color}`);
    occupiedZones.add(zone);
    zoneCounts[zone - 1]++;
    const assignment = {game, classification, color, zone, token};
    assignments.push(assignment);
    gameAssignments.push(assignment);
  }
  gameGroups.push({game, assignments: gameAssignments});
}

if (missingGames.length) throw new Error(`Games without canonical colors: ${missingGames.join(', ')}`);
if (occupiedZones.size !== vaultColorZoneNames.length) {
  const missingZones = vaultColorZoneNames.map((name, index) => ({name, number: index + 1})).filter(zone => !occupiedZones.has(zone.number));
  throw new Error(`Palette does not occupy all 24 RGB zones: ${missingZones.map(zone => zone.name).join(', ')}`);
}

const rgb = hex => [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16)).join(' ');
const escapeRegExp = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const tokenStart = '/* BEGIN generated Vault classification color tokens */';
const tokenEnd = '/* END generated Vault classification color tokens */';
const tokensUrl = new URL('../src/styles/tokens.css', import.meta.url);
let tokenSource = readFileSync(tokensUrl, 'utf8');
for (const classification of Object.keys(pokemonVaultColors)) {
  const token = escapeRegExp(vaultColorTokenName('Pokémon', classification));
  tokenSource = tokenSource.replace(new RegExp(`${token}:\\s*[0-9]+\\s+[0-9]+\\s+[0-9]+;`, 'g'), '');
}
tokenSource = tokenSource.replace(/--vault-tint-unknown:\s*[0-9]+\s+[0-9]+\s+[0-9]+;/g, '');
tokenSource = tokenSource.replace(/^[ \t]+\r?$/gm, '');
const tokenLines = [];
for (let index = 0; index < assignments.length; index += 8) {
  tokenLines.push(`  ${assignments.slice(index, index + 8).map(item => `${item.token}:${rgb(item.color)}`).join(';')};`);
}
const newline = tokenSource.includes('\r\n') ? '\r\n' : '\n';
const tokenBlock = [tokenStart, ':root{', ...tokenLines, '}', tokenEnd].join(newline);
const oldStart = tokenSource.indexOf(tokenStart);
const oldEnd = tokenSource.indexOf(tokenEnd);
if (oldStart >= 0 && oldEnd < oldStart) throw new Error('Malformed generated token block in tokens.css');
if (oldStart >= 0) {
  tokenSource = `${tokenSource.slice(0, oldStart)}${tokenBlock}${tokenSource.slice(oldEnd + tokenEnd.length)}`;
} else {
  const anchor = tokenSource.indexOf(':root[data-theme="dark"]');
  tokenSource = anchor < 0 ? `${tokenSource.trimEnd()}${newline}${tokenBlock}${newline}`
    : `${tokenSource.slice(0, anchor)}${tokenBlock}${newline}${tokenSource.slice(anchor)}`;
}
writeFileSync(tokensUrl, tokenSource);

const sections = [];
let section = [];
let sectionCount = 0;
const sectionLimit = 235;
for (const group of gameGroups) {
  if (section.length && sectionCount + group.assignments.length > sectionLimit) {
    sections.push(section);
    section = [];
    sectionCount = 0;
  }
  section.push(group);
  sectionCount += group.assignments.length;
}
if (section.length) sections.push(section);

const registerDirectory = new URL('../docs/vault-color-register/', import.meta.url);
mkdirSync(registerDirectory, {recursive: true});
const partNames = new Set();
for (let index = 0; index < sections.length; index++) {
  const fileName = `part-${String(index + 1).padStart(2, '0')}.md`;
  partNames.add(fileName);
  const groups = sections[index];
  const partAssignments = groups.flatMap(group => group.assignments);
  const lines = [
    `# Vault color register — part ${index + 1} of ${sections.length}`, '',
    `Games ${groups[0].game} through ${groups.at(-1).game}; ${partAssignments.length} unique assignments. See the [register index](../vault-color-register.md) for zone totals and other parts.`, '',
    '| Game | Classification | HEX | RGB zone |', '| --- | --- | --- | --- |',
    ...partAssignments.map(({game, classification, color, zone}) => `| ${game} | ${classification} | \`${color}\` | ${String(zone).padStart(2, '0')}: ${vaultColorZoneNames[zone - 1]} |`)
  ];
  writeFileSync(new URL(fileName, registerDirectory), `${lines.join('\n')}\n`);
}
for (const fileName of readdirSync(registerDirectory)) {
  if (/^part-\d+\.md$/.test(fileName) && !partNames.has(fileName)) unlinkSync(new URL(fileName, registerDirectory));
}

const indexLines = [
  '# Vault color register', '',
  `Generated from the canonical source maps. It covers ${CARD_GAMES.length} registered games and ${assignments.length} game/classification assignments. Every assignment has a globally unique six-digit HEX code, and the current palette uses all 24 RGB zones.`, '',
  'These HEX codes are internal display colors chosen to distinguish registered game classifications. Unless a source explicitly says otherwise, they are not official publisher color specifications. The researched taxonomy and edition caveats are in the [Block 1 game and color audit](block-1-game-color-audit.md).', '',
  '## Current assignments by zone', '',
  '| Zone | RGB group | Assignments |', '| ---: | --- | ---: |',
  ...vaultColorZoneNames.map((name, index) => `| ${String(index + 1).padStart(2, '0')} | ${name} | ${zoneCounts[index]} |`), '',
  '## Per-game assignments', '',
  ...sections.map((groups, index) => `- [Part ${String(index + 1).padStart(2, '0')}: ${groups[0].game}–${groups.at(-1).game}](vault-color-register/part-${String(index + 1).padStart(2, '0')}.md) (${groups.reduce((count, group) => count + group.assignments.length, 0)} assignments)`), '',
  'The [color reference](block-1-color-reference.md) defines the exact RGB boundaries. CSS tokens are generated from the same source maps in `src/styles/tokens.css`.'
];
writeFileSync(new URL('../docs/vault-color-register.md', import.meta.url), `${indexLines.join('\n')}\n`);
