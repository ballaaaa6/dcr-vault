import {createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {catalogSelect} from '../components/catalog-select.js';
import {dropdown} from '../components/dropdown.js';
import {searchClearButton} from '../components/search-clear.js';
import {searchIcon} from '../components/search-icon.js';
import {optionsFor} from './search-catalog.js';
import {escapeHTML} from '../utils/format.js';
import '../styles/card-search.css';

const filterPrefix = 'card-search-filter';
const filters = [
  ['game', 'Game', 'All games'], ['language', 'Language', 'All languages'], ['set', 'Set', 'Any set'],
  ['number', 'Exact card number', 'Any card number'], ['rarity', 'Rarity', 'Any rarity'],
  ['variant', 'Printing / Variant', 'Any printing'], ['year', 'Release year', 'Any year']
];
const sortOptions = [['match', 'Best match'], ['name', 'Name A–Z'], ['release', 'Newest release'], ['number', 'Card number']];
let filterRoots = [];

function filterField([field, label, placeholder]) {
  const id = filterPrefix + '-' + field;
  return `<div class="card-search-field"><label for="${id}-input">${label}</label>
    <input type="hidden" id="${id}">
    <div class="catalog-control" data-card-filter="${field}" data-label="${label}" data-placeholder="${placeholder}"></div>
  </div>`;
}

export function unmountCardSearchFilters() {
  filterRoots.forEach(root => root.unmount());
  filterRoots = [];
}

const normalizeFilterText = value => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();

async function filterOptions(field, query) {
  const term = normalizeFilterText(query);
  return (await optionsFor(field, '')).filter(option => normalizeFilterText(option).includes(term));
}

function mountFilters(page, params, changePreference) {
  for (const element of page.querySelectorAll('[data-card-filter]')) {
    const {cardFilter:field, label, placeholder} = element.dataset;
    const proxy = document.getElementById(filterPrefix + '-' + field);
    proxy.value = params.get(field) || '';
    const root = createRoot(element);
    root.render(createElement(catalogSelect, {
      field, label, placeholder, maxLength:120, optionsFor:filterOptions, idPrefix:filterPrefix,
      restricted:true, initialValue:proxy.value,
      onEdit:() => changePreference(field, proxy.value), onBlur:() => {},
      emptyMessage: field === 'game' || field === 'language' ? undefined : 'Options will be available when the catalog is connected.'
    }));
    filterRoots.push(root);
  }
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

export function cardSearchPage({wishlist, query, sort}) {
  const title = wishlist ? 'Wishlist' : 'Card Search';
  return `<main class="app-page card-search-page">
    <div class="card-search-heading">
      <h1>${title}</h1>
      <nav class="card-search-tabs" aria-label="Cards">
        <a href="/cards"${wishlist ? '' : ' aria-current="page"'}>Search</a>
        <a href="/cards/wishlist"${wishlist ? ' aria-current="page"' : ''}>Wishlist</a>
      </nav>
    </div>
    ${wishlist ? '' : searchForm(query)}
    ${wishlist ? '' : `<div class="card-search-toolbar">
      ${dropdown({id:'card-search-sort', label:'Sort cards', options:sortOptions, value:sort, align:'end'})}
      <button class="btn btn-ghost" data-card-layout="grid" aria-pressed="true" type="button">Grid</button>
      <button class="btn btn-ghost" data-card-layout="list" aria-pressed="false" type="button">List</button>
    </div>`}
    <section class="surface-card card-search-empty" aria-labelledby="card-search-status">
      <h2 id="card-search-status">${wishlist ? 'Your wishlist is empty' : 'Card catalog coming soon'}</h2>
      <p>${wishlist ? 'You can save cards here when the catalog becomes available.' : 'Card results and filters will be available when the catalog is connected.'}</p>
      ${wishlist ? '<a class="btn btn-primary" href="/cards">Back to Card Search</a>' : ''}
    </section>
  </main>`;
}

export function initializeCardSearch() {
  const page = document.querySelector('.card-search-page');
  const buttons = page.querySelectorAll('[data-card-layout]');
  const choose = layout => {
    page.dataset.layout = layout;
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.cardLayout === layout)));
  };
  const params = new URLSearchParams(location.search);
  const sort = page.querySelector('select');
  if (!sort) return;
  const changePreference = (key, value) => {
    const current = new URLSearchParams(location.search);
    if (value) current.set(key, value);
    else current.delete(key);
    history.replaceState(history.state, '', current.size ? '/cards?' + current : '/cards');
  };
  mountFilters(page, params, changePreference);
  const more = page.querySelector('.card-search-more');
  const advanced = page.querySelector('#card-search-advanced');
  const showAdvanced = open => {
    advanced.hidden = !open;
    more.setAttribute('aria-expanded', String(open));
  };
  showAdvanced(filters.slice(3).some(([field]) => params.has(field)));
  more.addEventListener('click', () => showAdvanced(advanced.hidden));
  sort.addEventListener('change', () => changePreference('sort', sort.value));
  choose(params.get('view') === 'list' ? 'list' : 'grid');
  buttons.forEach(button => button.addEventListener('click', () => {
    choose(button.dataset.cardLayout);
    changePreference('view', button.dataset.cardLayout);
  }));
  page.querySelector('.search-clear').addEventListener('click', () => changePreference('q', ''));
  page.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    changePreference('q', page.querySelector('#card-search-query').value.trim());
  });
}
