import {dropdown} from '../components/dropdown.js';
import {searchClearButton} from '../components/search-clear.js';
import {searchIcon} from '../components/search-icon.js';
import {escapeHTML} from '../utils/format.js';
import '../styles/card-search.css';

const filters = [
  ['Game', 'All games'], ['Language', 'All languages'], ['Set', 'Any set'],
  ['Rarity', 'Any rarity'], ['Printing / Variant', 'Any printing'], ['Release year', 'Any year']
];
const sortOptions = [['match', 'Best match'], ['name', 'Name A–Z'], ['release', 'Newest release'], ['number', 'Card number']];

function unavailableFilter([label, placeholder]) {
  return `<label class="card-search-field">${label}<input class="rounded-input" placeholder="${placeholder}" disabled></label>`;
}

function searchForm(query) {
  return `<form action="/cards" class="surface-card card-search-form">
    <div class="search-bar">
      <input type="search" id="card-search-query" name="q" value="${escapeHTML(query)}" aria-label="Search cards" placeholder="Search by card name, number, or set code" maxlength="120">
      ${searchClearButton()}
      <button class="search-button" type="submit">${searchIcon()}<span>Search</span></button>
    </div>
    <div class="card-search-filters">${filters.slice(0, 3).map(unavailableFilter).join('')}</div>
    <details class="card-search-more">
      <summary>More filters</summary>
      <div class="card-search-filters">
        <label class="card-search-field">Exact card number<input class="rounded-input" placeholder="Card number" disabled></label>
        ${filters.slice(3).map(unavailableFilter).join('')}
      </div>
    </details>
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
    current.set(key, value);
    history.replaceState(history.state, '', '/cards?' + current);
  };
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
