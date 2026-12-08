import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cardDetailRows,
  cardDetailStats,
  cardDetailsPage,
  cardHeadingMeta,
  cardLanguageToggle,
  cardOverviewItems,
  parseCardTextEntries,
} from './catalog-card-details.js';

test('orders Page 1 fields broad-to-narrow with full-width Set and no duplicate set code prefix', () => {
  const items = cardOverviewItems({
    game_name: 'Pokémon',
    language_name: 'English',
    set_code: 'PBL',
    set_name: '[PBL]-Plasma Blast',
    card_no: '024',
    card_type: 'Pokémon',
    card_subtype: 'Lightning',
    release_date: 'Aug 14, 2013',
    artist: '5ban Graphics',
    series: 'Black & White',
    variant: 'Reverse Holofoil',
  });
  assert.deepEqual(items.map(item => [item.label, item.value, item.fullWidth]), [
    ['Game', 'Pokémon', false],
    ['Language', 'English', false],
    ['Set', 'Plasma Blast', true],
    ['Set Code', 'PBL', false],
    ['Card Number', '#024', false],
    ['Card Type', 'Pokémon', false],
    ['Subtype', 'Lightning', false],
    ['Release Date', 'Aug 14, 2013', false],
    ['Artist', '5ban Graphics', false],
    ['Series', 'Black & White', false],
    ['Variant / Finish', 'Reverse Holofoil', false],
  ]);
});

test('omits empty fields and expands lone odd items in 2-column segments to full width', () => {
  const items = cardOverviewItems({
    game_name: 'Pokémon',
    set_display: '[SV1] Scarlet & Violet',
    set_code: 'SV1',
    card_no: '006',
    card_type: 'Pokémon',
    card_subtype: 'Grass',
    release_date: 'Jul 17, 2026',
    artist: '',
  });
  assert.equal(items.some(item => item.label === 'Artist'), false);
  assert.equal(items.some(item => item.label === 'Language'), false);
  assert.deepEqual(items.map(item => [item.label, item.value, item.fullWidth]), [
    ['Game', 'Pokémon', true],
    ['Set', 'Scarlet & Violet', true],
    ['Set Code', 'SV1', false],
    ['Card Number', '#006', false],
    ['Card Type', 'Pokémon', false],
    ['Subtype', 'Grass', false],
    ['Release Date', 'Jul 17, 2026', true],
  ]);
  const legacyRows = Object.fromEntries(cardDetailRows({card_no: '006', card_subtype: 'Grass', card_category: 'Pokémon'}));
  assert.equal(legacyRows['Card Number'], '#006');
  assert.equal('Artist' in legacyRows, false);
});

test('extracts prioritized Page 2 stats from details, details_json, and legacy fields without dropping zeros', () => {
  const fromObject = cardDetailStats({
    details: {
      retreat_cost: 0,
      weakness: {type: 'Fighting', value: '×2'},
      hp: 90,
      stage: 'Stage 1',
      evolves_from: 'Electrike',
      custom_note: 'Promo',
      empty_field: '',
    },
  });
  assert.deepEqual(fromObject.map(stat => [stat.label, stat.value]), [
    ['HP', '90'],
    ['Stage', 'Stage 1'],
    ['Evolves From', 'Electrike'],
    ['Weakness', 'Fighting ×2'],
    ['Retreat', '0'],
    ['Custom Note', 'Promo'],
  ]);

  const fromJson = cardDetailStats({
    details_json: JSON.stringify({cost: 0, inkable: true, lore: 2, colors: ['Amber', 'Steel']}),
  });
  assert.deepEqual(fromJson.map(stat => [stat.label, stat.value]), [
    ['Cost', '0'],
    ['Lore', '2'],
    ['Color', 'Amber, Steel'],
    ['Inkable', 'Yes'],
  ]);

  const fromLegacy = cardDetailStats({level: 8, cost: 0});
  assert.deepEqual(fromLegacy.map(stat => [stat.label, stat.value]), [
    ['Cost', '0'],
    ['Level', '8'],
  ]);

  const fromBackendKeys = cardDetailStats({
    details: {
      defense_hp: '5',
      inkwell: true,
      cmc: '1',
      mana_cost: '{R}',
      cost_or_life: '10',
      evolve_from: 'Electrike',
      stage: 'Stage 1',
      hp: '120',
    },
  });
  assert.deepEqual(fromBackendKeys.map(stat => [stat.label, stat.value]), [
    ['HP', '120'],
    ['Stage', 'Stage 1'],
    ['Evolves From', 'Electrike'],
    ['Cost / Life', '10'],
    ['Mana Cost', '{R}'],
    ['CMC', '1'],
    ['Inkable', 'Yes'],
    ['Defense / HP', '5'],
  ]);
});

test('expands sparse Page 1 cards (<= 6 items) to 1 item per row', () => {
  const sparse = cardOverviewItems({
    game_name: 'Pokémon',
    language_name: 'English',
    set_name: 'Pitch Black',
    card_no: '006',
    card_type: 'Pokémon',
  });
  assert.equal(sparse.length, 5);
  assert.equal(sparse.every(item => item.fullWidth), true);
});

test('formats multi-part attacks, Ability/Rule/Trigger/Inherited/Security/Back badges, and plain text', () => {
  const pokemonText = parseCardTextEntries(
    '[Ability] Hide \'n\' Sneak: Prevent all effects. || [Colorless] Matcha Spin (30): Heal 30 damage. || [Colorless] Bite (20) || [Rule] When your Pokémon ex is Knocked Out, your opponent takes 2 Prize cards.'
  );
  assert.deepEqual(pokemonText, [
    {kind: 'Ability', heading: 'Hide \'n\' Sneak', body: 'Prevent all effects.'},
    {kind: '', heading: '[Colorless] Matcha Spin (30)', body: 'Heal 30 damage.'},
    {kind: '', heading: '[Colorless] Bite (20)', body: ''},
    {kind: 'Rule', heading: '', body: 'When your Pokémon ex is Knocked Out, your opponent takes 2 Prize cards.'},
  ]);

  const multiGameText = parseCardTextEntries(
    '[On Play] Draw 2 cards. || [Trigger] Play this card. || [Inherited] +2000 DP. || [Security] Play without paying. || [Back] Flip to leader unit.'
  );
  assert.deepEqual(multiGameText, [
    {kind: '', heading: '[On Play]', body: 'Draw 2 cards.'},
    {kind: 'Trigger', heading: '', body: 'Play this card.'},
    {kind: 'Inherited', heading: '', body: '+2000 DP.'},
    {kind: 'Security', heading: '', body: 'Play without paying.'},
    {kind: 'Back', heading: '', body: 'Flip to leader unit.'},
  ]);
});

test('reports hasContent false when Page 2 has no stats, description, or flavor text', () => {
  const emptyPage = cardDetailsPage({name: 'Plain Card', set_name: 'Promo'});
  assert.equal(emptyPage.hasContent, false);
  assert.deepEqual(emptyPage.stats, []);
  assert.deepEqual(emptyPage.textEntries, []);
  assert.equal(emptyPage.flavorText, '');

  const flavorOnly = cardDetailsPage({flavor_text: 'It discharges electricity from its mane.'});
  assert.equal(flavorOnly.hasContent, true);
  assert.equal(flavorOnly.flavorText, 'It discharges electricity from its mane.');
});

test('defaults to local language and switches title, rarity, Page 1, and Page 2 when toggling LOCAL / EN', () => {
  const jpCard = {
    lang: 'ja',
    name: 'ライボルト',
    name_en: 'Manectric',
    rarity: 'レア',
    rarity_en: 'Rare',
    set_code: 'BW8',
    set_name: 'ラセンフォース',
    set_name_en: 'Plasma Freeze',
    card_type: 'ポケモン',
    card_type_en: 'Pokémon',
    description: '[雷] らいげき (50): コインを1回投げる。',
    description_en: '[Lightning] Thunder Strike (50): Flip a coin.',
  };

  assert.deepEqual(cardLanguageToggle(jpCard), {localCode: 'JA', enCode: 'EN'});
  assert.equal(cardLanguageToggle({...jpCard, lang: 'en'}), null);
  assert.equal(cardLanguageToggle({lang: 'ja', name: 'ライボルト'}), null);

  const localHeading = cardHeadingMeta(jpCard, 'local');
  assert.equal(localHeading.title, 'ライボルト');
  assert.equal(localHeading.subtitle, 'Manectric');
  assert.equal(localHeading.rarity, 'レア');

  const enHeading = cardHeadingMeta(jpCard, 'en');
  assert.equal(enHeading.title, 'Manectric');
  assert.equal(enHeading.subtitle, 'ライボルト');
  assert.equal(enHeading.rarity, 'Rare');

  const localOverview = Object.fromEntries(cardOverviewItems(jpCard, 'local').map(i => [i.label, i.value]));
  assert.equal(localOverview.Set, 'ラセンフォース');
  assert.equal(localOverview['Card Type'], 'ポケモン');

  const enOverview = Object.fromEntries(cardOverviewItems(jpCard, 'en').map(i => [i.label, i.value]));
  assert.equal(enOverview.Set, 'Plasma Freeze');
  assert.equal(enOverview['Card Type'], 'Pokémon');

  assert.equal(cardDetailsPage(jpCard, 'local').textEntries[0].body, 'コインを1回投げる。');
  assert.equal(cardDetailsPage(jpCard, 'en').textEntries[0].body, 'Flip a coin.');
});
