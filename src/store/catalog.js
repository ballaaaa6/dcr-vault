const filterCache = new Map();
const CATALOG_CACHE_VERSION = '12';

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    credentials: 'same-origin',
    headers: {'Accept': 'application/json', ...options.headers},
    ...options,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.detail || data.error || 'Request failed.');
  return data;
}

export async function fetchCatalogFilters({game = '', language = '', set = '', cardType = ''} = {}) {
  const key = `${game}\0${language}\0${set}\0${cardType}`;
  if (filterCache.has(key)) return filterCache.get(key);
  const params = new URLSearchParams();
  if (game) params.set('game', game);
  if (language) params.set('language', language);
  if (set) params.set('set', set);
  if (cardType) params.set('card_type', cardType);
  params.set('_v', CATALOG_CACHE_VERSION);
  const qs = params.toString();
  const promise = requestJson(`/api/catalog/filters${qs ? `?${qs}` : ''}`)
    .catch(err => {
      filterCache.delete(key);
      throw err;
    });
  filterCache.set(key, promise);
  return promise;
}

export async function searchCatalogCards({
  q = '',
  game = '',
  language = '',
  set = '',
  number = '',
  rarity = '',
  cardType = '',
  subtype = '',
  sort = 'match',
  limit = 40,
  offset = 0,
} = {}) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (game) params.set('game', game);
  if (language) params.set('language', language);
  if (set) params.set('set', set);
  if (number) params.set('number', number);
  if (rarity) params.set('rarity', rarity);
  if (cardType) params.set('card_type', cardType);
  if (subtype) params.set('subtype', subtype);
  if (sort) params.set('sort', sort);
  params.set('limit', String(limit));
  params.set('offset', String(offset));
  params.set('_v', CATALOG_CACHE_VERSION);
  return requestJson(`/api/catalog/cards?${params.toString()}`);
}

export async function fetchWishlist() {
  return requestJson('/api/wishlist');
}

export async function addToWishlist(card) {
  return requestJson('/api/wishlist', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      game: card.game,
      gameName: card.game_name || card.gameName || '',
      cardUid: card.card_uid || card.cardUid,
      lang: card.lang,
      name: card.name,
      nameEn: card.name_en || card.nameEn || '',
      cardNo: card.card_no || card.cardNo || '',
      setCode: card.set_code || card.setCode || '',
      setName: card.set_name || card.setName || '',
      setDisplay: card.set_display_en || card.set_display || card.setDisplay || '',
      rarity: card.rarity_en || card.rarity || '',
      year: card.year || '',
      imgUrl: card.img_url || card.imgUrl || '',
    }),
  });
}

export async function removeFromWishlist({id, game, cardUid, lang}) {
  const params = new URLSearchParams();
  if (id) params.set('id', id);
  else {
    params.set('game', game);
    params.set('cardUid', cardUid);
    params.set('lang', lang);
  }
  return requestJson(`/api/wishlist?${params.toString()}`, {method: 'DELETE'});
}
