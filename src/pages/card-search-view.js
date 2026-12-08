import {dropdown} from '../components/dropdown.js';
import {heartCheckbox} from '../components/heart-checkbox.js';
import {searchClearButton} from '../components/search-clear.js';
import {searchIcon} from '../components/search-icon.js';
import {resolveHoloEffect} from '../utils/card-holo-rarity.js';
import {catalogImageUrl} from '../utils/catalog-image.js';
import {escapeHTML} from '../utils/format.js';

export const filterPrefix = 'card-search-filter';
export const filters = [
  ['game', 'Game', 'All games'],
  ['language', 'Language', 'All languages'],
  ['set', 'Set', 'Any set'],
  ['number', 'Exact card number', 'Any card number'],
  ['rarity', 'Rarity', 'Any rarity'],
  ['card_type', 'Card Type', 'Any card type'],
  ['subtype', 'Subtype', 'Any subtype'],
];
export const sortOptions = [
  ['match', 'Best match'],
  ['name', 'Name A–Z'],
  ['release', 'Newest release'],
  ['number', 'Card number'],
];

function filterField([field, label, placeholder]) {
  const id = filterPrefix + '-' + field;
  return `<div class="card-search-field"><label for="${id}-input">${label}</label>
    <input type="hidden" id="${id}">
    <div class="catalog-control" data-card-filter="${field}" data-label="${label}" data-placeholder="${placeholder}"></div>
  </div>`;
}

function searchForm(query) {
  return `<form action="/cards" class="surface-card card-search-form">
    <div class="search-bar">
      <input type="search" id="card-search-query" name="q" value="${escapeHTML(query)}" aria-label="Search cards" placeholder="Search by card name, number, or set code" maxlength="120">
      ${searchClearButton()}
      <button class="search-button" type="submit">${searchIcon()}<span>Search</span></button>
    </div>
    <div class="card-search-filters card-search-primary-filters">
      ${filters.slice(0, 3).map(filterField).join('')}
      <button class="btn btn-ghost card-search-more" type="button" aria-expanded="false" aria-controls="card-search-advanced">More filters</button>
    </div>
    <div class="card-search-filters card-search-advanced" id="card-search-advanced" hidden>
      ${filters.slice(3).map(filterField).join('')}
    </div>
  </form>`;
}

export function cardSearchPageMarkup({wishlist, query, sort}) {
  const title = wishlist ? 'Wishlist' : 'Card Search';
  return `<main class="app-page card-search-page" data-wishlist="${wishlist ? 'true' : 'false'}">
    <div class="card-search-heading">
      <h1>${title}</h1>
      <nav class="card-search-tabs" aria-label="Cards">
        <a href="/cards"${wishlist ? '' : ' aria-current="page"'}>Search</a>
        <a href="/cards/wishlist"${wishlist ? ' aria-current="page"' : ''}>Wishlist</a>
      </nav>
    </div>
    ${wishlist ? '' : searchForm(query)}
    <div class="card-search-toolbar">
      <span class="card-search-count" id="card-search-count"></span>
      <div class="card-search-toolbar-actions">
        ${wishlist ? '' : dropdown({id: 'card-search-sort', label: 'Sort cards', options: sortOptions, value: sort || 'match', align: 'end'})}
        <button class="btn btn-ghost" data-card-layout="grid" aria-pressed="true" type="button">Grid</button>
        <button class="btn btn-ghost" data-card-layout="list" aria-pressed="false" type="button">List</button>
      </div>
    </div>
    <div id="card-search-results">
      <section class="surface-card card-search-empty" aria-labelledby="card-search-status">
        <h2 id="card-search-status">${wishlist ? 'Loading your wishlist…' : 'Search the card catalog'}</h2>
        <p>${wishlist ? 'Fetching your saved cards.' : 'Enter a card name, number, or set code, or choose a game filter to browse.'}</p>
      </section>
    </div>
  </main>`;
}

export function cardIdentityKey(card) {
  return `${encodeURIComponent(card.game || '')}|${encodeURIComponent(card.card_uid || card.cardUid || '')}|${encodeURIComponent(card.lang || '')}`;
}

function cardTitle(card) {
  return card.name_en || card.nameEn || card.name || 'Untitled Card';
}

function cardSubtitle(card) {
  const primary = cardTitle(card);
  const local = card.name || '';
  return local && local !== primary ? local : '';
}

function cardSetLabel(card) {
  return card.set_display_en || card.set_display || card.setDisplay || card.set_name_en || card.set_name || card.setName || card.set_code || card.setCode || '';
}

export function renderCatalogCard(card, wishlistKeys) {
  const key = cardIdentityKey(card);
  const saved = wishlistKeys.has(key);
  const title = cardTitle(card);
  const subtitle = cardSubtitle(card);
  const setLabel = cardSetLabel(card);
  const number = card.card_no || card.cardNo || card.collector_no || '';
  const rarity = card.rarity_en || card.rarity || '';
  const holo = resolveHoloEffect(card);
  const seedX = Math.random();
  const seedY = Math.random();
  const stageStyle = `--seedx:${seedX.toFixed(4)};--seedy:${seedY.toFixed(4)};--cosmosbg:${Math.floor(seedX * 734)}px ${Math.floor(seedY * 1280)}px;`;
  const gameLabel = card.game_name || card.gameName || card.game || '';
  const langLabel = card.language_name || (card.lang ? card.lang.toUpperCase() : '');
  const imgUrl = catalogImageUrl(card.img_url || card.imgUrl || '');
  const numberYear = [number ? `#${number}` : '', card.year || ''].filter(Boolean).join(' · ');
  const wishlistLabel = saved ? 'Remove from wishlist' : 'Save to wishlist';
  const cardImg = imgUrl
    ? `<img src="${escapeHTML(imgUrl)}" alt="${escapeHTML(title)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'catalog-card-placeholder',textContent:'No image'}))">`
    : '<div class="catalog-card-placeholder">No image</div>';

  return `<article class="surface-card catalog-card" data-card-key="${escapeHTML(key)}">
    <div class="catalog-card-media">
      <button type="button" class="catalog-card-inspect" data-card-inspect="${escapeHTML(key)}" aria-label="Inspect ${escapeHTML(title)}">
        <div class="holo-card-stage" data-holo="${escapeHTML(holo.effect)}" data-holo-seeded="1" style="${stageStyle}">
          <div class="holo-card-rotator">
            <div class="holo-card-front">${cardImg}<div class="holo-card-shine"></div><div class="holo-card-glare"></div></div>
          </div>
        </div>
      </button>
      <label class="catalog-wishlist-float">
        ${heartCheckbox(`data-wishlist-toggle="${escapeHTML(key)}" aria-label="${wishlistLabel}"${saved ? ' checked' : ''}`)}
      </label>
    </div>
    <div class="catalog-card-body">
      <div class="catalog-card-game">${escapeHTML(gameLabel)}${langLabel ? ` · ${escapeHTML(langLabel)}` : ''}</div>
      <h3 class="catalog-card-title">${escapeHTML(title)}</h3>
      ${subtitle ? `<p class="catalog-card-subtitle">${escapeHTML(subtitle)}</p>` : ''}
      ${setLabel ? `<p class="catalog-card-set">${escapeHTML(setLabel)}</p>` : ''}
      <div class="catalog-card-footer">
        ${numberYear ? `<span class="catalog-card-number">${escapeHTML(numberYear)}</span>` : '<span></span>'}
        ${rarity ? `<span class="catalog-rarity-badge" data-rarity-tier="${escapeHTML(holo.tier)}">${escapeHTML(rarity)}</span>` : ''}
      </div>
    </div>
  </article>`;
}

export function renderCatalogEmpty(container, title, message, {showBack = false} = {}) {
  container.innerHTML = `<section class="surface-card card-search-empty" aria-labelledby="card-search-status">
    <h2 id="card-search-status">${escapeHTML(title)}</h2>
    <p>${escapeHTML(message)}</p>
    ${showBack ? '<a class="btn btn-primary" href="/cards">Back to Card Search</a>' : ''}
  </section>`;
}
