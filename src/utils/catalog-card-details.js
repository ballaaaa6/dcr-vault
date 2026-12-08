function value(card, ...keys) {
  for (const key of keys) {
    const item = card[key];
    if (Array.isArray(item)) {
      const values = item.filter(part => typeof part === 'string' && part.trim());
      if (values.length) return values.join(', ');
    } else if ((typeof item === 'string' && item.trim()) || typeof item === 'number') return String(item).trim();
  }
  return '';
}

export function cardDetailRows(card) {
  const number = value(card, 'card_no', 'cardNo', 'collector_no');
  return [
    ['Set', value(card, 'set_display_en', 'set_display', 'setDisplay', 'set_name_en', 'set_name', 'setName')],
    ['Card Number', number ? `#${number}` : ''],
    ['Release Date', value(card, 'release_date', 'releaseDate', 'year')],
    ['Card Type', value(card, 'card_type_en', 'card_category', 'card_type', 'cardType')],
    ['Subtype', value(card, 'card_subtype', 'subtype_en', 'subtype', 'subtypeDetail')],
    ['Artist', value(card, 'artist', 'illustrator')],
    ['Series', value(card, 'series_en', 'series', 'series_name')],
    ['Set Code', value(card, 'set_code', 'setCode')],
    ['Variant / Finish', value(card, 'variant', 'finish')],
    ['Game', value(card, 'game_name', 'gameName', 'game')],
    ['Language', value(card, 'language_name', 'languageName', 'language', 'lang')],
    ['HP', value(card, 'hp')],
    ['Stage', value(card, 'stage')],
    ['Attribute', value(card, 'attribute')],
    ['Level', value(card, 'level')],
    ['Power', value(card, 'power')],
    ['Cost', value(card, 'cost')],
  ].filter(([label, entry]) => entry || ['Set', 'Card Number', 'Release Date', 'Card Type', 'Subtype', 'Artist'].includes(label));
}
