import {createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {catalogSelect} from '../components/catalog-select.js';
import {showToast} from '../components/toast.js';
import {addToWishlist, fetchCatalogFilters, fetchWishlist, removeFromWishlist, searchCatalogCards} from '../store/catalog.js';
import {
  cardIdentityKey,
  cardSearchPageMarkup,
  filterPrefix,
  filters,
  renderCatalogCard,
  renderCatalogEmpty,
} from './card-search-view.js';
import '../styles/card-search.css';

const PAGE_SIZE = 40;
let filterRoots = [];
let activeQueryVersion = 0;

export function unmountCardSearchFilters() {
  filterRoots.forEach(root => root.unmount());
  filterRoots = [];
}

const normalizeFilterText = value => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();

function currentFilterValue(field) {
  return document.getElementById(`${filterPrefix}-${field}`)?.value?.trim() || '';
}

async function filterOptions(field, query) {
  const term = normalizeFilterText(query);
  const data = await fetchCatalogFilters({
    game: currentFilterValue('game'),
    language: currentFilterValue('language'),
    set: currentFilterValue('set'),
  });
  const listMap = {
    game: data.games || [],
    language: data.languages || [],
    set: data.sets || [],
    rarity: data.rarities || [],
    variant: data.variants || [],
    year: data.years || [],
    number: [],
  };
  const values = listMap[field] || [];
  return term ? values.filter(option => normalizeFilterText(option).includes(term)) : values;
}

function mountFilters(page, params, onFilterChange) {
  for (const element of page.querySelectorAll('[data-card-filter]')) {
    const {cardFilter: field, label, placeholder} = element.dataset;
    const proxy = document.getElementById(filterPrefix + '-' + field);
    proxy.value = params.get(field) || '';
    const root = createRoot(element);
    root.render(createElement(catalogSelect, {
      field,
      label,
      placeholder,
      maxLength: 120,
      optionsFor: filterOptions,
      idPrefix: filterPrefix,
      restricted: field !== 'number',
      initialValue: proxy.value,
      onEdit: () => onFilterChange(field, proxy.value),
      onBlur: () => {
        if (field === 'number') onFilterChange(field, proxy.value);
      },
      emptyMessage: field === 'number'
        ? 'Type any card number to filter.'
        : (field === 'game' || field === 'language' || field === 'year'
          ? 'No matching options.'
          : 'Select a game first to view options.'),
    }));
    filterRoots.push(root);
  }
}

export function cardSearchPage(options) {
  return cardSearchPageMarkup(options);
}

export function initializeCardSearch() {
  const page = document.querySelector('.card-search-page');
  if (!page) return;
  const isWishlist = page.dataset.wishlist === 'true';
  const resultsEl = document.getElementById('card-search-results');
  const countEl = document.getElementById('card-search-count');
  const buttons = page.querySelectorAll('[data-card-layout]');
  const params = new URLSearchParams(location.search);

  const choose = layout => {
    page.dataset.layout = layout;
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.cardLayout === layout)));
  };
  choose(params.get('view') === 'list' ? 'list' : 'grid');

  const changePreference = (key, value) => {
    const current = new URLSearchParams(location.search);
    if (value) current.set(key, value);
    else current.delete(key);
    const base = isWishlist ? '/cards/wishlist' : '/cards';
    history.replaceState(history.state, '', current.size ? `${base}?${current}` : base);
  };

  buttons.forEach(button => button.addEventListener('click', () => {
    choose(button.dataset.cardLayout);
    changePreference('view', button.dataset.cardLayout);
  }));

  const cardsByKey = new Map();
  const wishlistKeys = new Set();

  async function syncWishlistKeys() {
    try {
      const data = await fetchWishlist();
      wishlistKeys.clear();
      for (const item of data.items || []) wishlistKeys.add(cardIdentityKey(item));
      return data.items || [];
    } catch {
      return null;
    }
  }

  resultsEl.addEventListener('click', async event => {
    const btn = event.target.closest('[data-wishlist-toggle]');
    if (!btn) return;
    const key = btn.dataset.wishlistToggle;
    const card = cardsByKey.get(key);
    if (!card) return;
    btn.disabled = true;
    try {
      if (wishlistKeys.has(key)) {
        await removeFromWishlist({
          id: card.id,
          game: card.game,
          cardUid: card.card_uid || card.cardUid,
          lang: card.lang,
        });
        wishlistKeys.delete(key);
        if (isWishlist) {
          btn.closest('.catalog-card')?.remove();
          countEl.textContent = `${wishlistKeys.size} saved card${wishlistKeys.size === 1 ? '' : 's'}`;
          if (!wishlistKeys.size) {
            renderCatalogEmpty(resultsEl, 'Your wishlist is empty', 'Save cards from Card Search to keep track of them here.', {showBack: true});
          }
        } else {
          btn.classList.remove('is-saved');
          btn.setAttribute('aria-pressed', 'false');
          btn.textContent = 'Wishlist';
        }
        showToast('Removed from wishlist.', 'info');
      } else {
        await addToWishlist(card);
        wishlistKeys.add(key);
        btn.classList.add('is-saved');
        btn.setAttribute('aria-pressed', 'true');
        btn.textContent = 'Saved';
        showToast('Saved to wishlist.', 'success');
      }
    } catch (err) {
      if (String(err.message).toLowerCase().includes('sign-in')) {
        location.href = `/login?next=${encodeURIComponent(location.pathname + location.search)}`;
        return;
      }
      showToast(err.message || 'Could not update wishlist.', 'error');
    } finally {
      btn.disabled = false;
    }
  });

  if (isWishlist) {
    (async () => {
      const items = await syncWishlistKeys();
      if (!items) {
        renderCatalogEmpty(resultsEl, 'Could not load wishlist', 'Please reload the page and try again.');
        return;
      }
      countEl.textContent = `${items.length} saved card${items.length === 1 ? '' : 's'}`;
      if (!items.length) {
        renderCatalogEmpty(resultsEl, 'Your wishlist is empty', 'Save cards from Card Search to keep track of them here.', {showBack: true});
        return;
      }
      cardsByKey.clear();
      items.forEach(item => cardsByKey.set(cardIdentityKey(item), item));
      resultsEl.innerHTML = `<div class="catalog-grid">${items.map(c => renderCatalogCard(c, wishlistKeys, {isWishlistPage: true})).join('')}</div>`;
    })();
    return;
  }

  let currentOffset = 0;
  let currentTotal = 0;
  let loadedCards = [];

  async function runSearch({append = false} = {}) {
    const version = ++activeQueryVersion;
    const q = page.querySelector('#card-search-query')?.value.trim() || '';
    const state = {
      q,
      game: currentFilterValue('game'),
      language: currentFilterValue('language'),
      set: currentFilterValue('set'),
      number: currentFilterValue('number'),
      rarity: currentFilterValue('rarity'),
      variant: currentFilterValue('variant'),
      year: currentFilterValue('year'),
      sort: page.querySelector('select')?.value || 'match',
    };

    const hasQuery = Boolean(state.q || state.game || state.language || state.set || state.number || state.rarity || state.variant || state.year);
    if (!hasQuery) {
      countEl.textContent = '';
      renderCatalogEmpty(resultsEl, 'Search the card catalog', 'Enter a card name, number, or set code, or choose a game filter to browse.');
      return;
    }

    if (!append) {
      currentOffset = 0;
      loadedCards = [];
      countEl.textContent = 'Searching…';
      renderCatalogEmpty(resultsEl, 'Searching catalog…', 'Looking up matching cards.');
    }

    try {
      const [data] = await Promise.all([
        searchCatalogCards({...state, limit: PAGE_SIZE, offset: currentOffset}),
        append ? Promise.resolve() : syncWishlistKeys(),
      ]);
      if (version !== activeQueryVersion) return;

      currentTotal = data.total || 0;
      const incoming = data.cards || [];
      loadedCards = append ? [...loadedCards, ...incoming] : incoming;
      currentOffset = loadedCards.length;

      if (!loadedCards.length) {
        countEl.textContent = '0 cards found';
        renderCatalogEmpty(resultsEl, 'No matching cards found', 'Try adjusting your search keywords or clearing a filter.');
        return;
      }

      cardsByKey.clear();
      loadedCards.forEach(c => cardsByKey.set(cardIdentityKey(c), c));
      countEl.textContent = `Showing ${loadedCards.length.toLocaleString()} of ${currentTotal.toLocaleString()} cards`;

      const hasMore = loadedCards.length < currentTotal;
      resultsEl.innerHTML = `<div class="catalog-grid">${loadedCards.map(c => renderCatalogCard(c, wishlistKeys)).join('')}</div>
        ${hasMore ? '<div class="catalog-load-more"><button type="button" class="btn btn-ghost" id="catalog-load-more">Load more cards</button></div>' : ''}`;

      const loadMoreBtn = document.getElementById('catalog-load-more');
      if (loadMoreBtn) {
        loadMoreBtn.addEventListener('click', () => {
          loadMoreBtn.disabled = true;
          loadMoreBtn.textContent = 'Loading…';
          runSearch({append: true});
        });
      }
    } catch (err) {
      if (version !== activeQueryVersion) return;
      countEl.textContent = '';
      renderCatalogEmpty(resultsEl, 'Catalog unavailable', err.message || 'Could not reach the card catalog.');
    }
  }

  const clearDependentFilters = fields => {
    let cleared = false;
    const current = new URLSearchParams(location.search);
    for (const field of fields) {
      const proxy = document.getElementById(`${filterPrefix}-${field}`);
      if (proxy && proxy.value) {
        proxy.value = '';
        cleared = true;
      }
      if (current.has(field)) {
        current.delete(field);
        cleared = true;
      }
    }
    if (cleared) {
      history.replaceState(history.state, '', current.size ? `/cards?${current}` : '/cards');
      window.dispatchEvent(new Event('intake-values-updated'));
    }
  };

  const onFilterChange = (key, value) => {
    changePreference(key, value);
    if (key === 'game') clearDependentFilters(['language', 'set', 'rarity', 'variant', 'year']);
    else if (key === 'language') clearDependentFilters(['set', 'rarity', 'variant']);
    else if (key === 'set') clearDependentFilters(['rarity', 'variant']);
    fetchCatalogFilters({
      game: currentFilterValue('game'),
      language: currentFilterValue('language'),
      set: currentFilterValue('set'),
    }).catch(() => {});
    runSearch();
  };

  fetchCatalogFilters().catch(() => {});
  mountFilters(page, params, onFilterChange);

  const sort = page.querySelector('select');
  const more = page.querySelector('.card-search-more');
  const advanced = page.querySelector('#card-search-advanced');
  const showAdvanced = open => {
    advanced.hidden = !open;
    more.setAttribute('aria-expanded', String(open));
  };
  showAdvanced(filters.slice(3).some(([field]) => params.has(field)));
  more.addEventListener('click', () => showAdvanced(advanced.hidden));
  if (sort) sort.addEventListener('change', () => { changePreference('sort', sort.value); runSearch(); });
  page.querySelector('.search-clear').addEventListener('click', () => {
    const input = page.querySelector('#card-search-query');
    if (input) input.value = '';
    changePreference('q', '');
    runSearch();
  });
  page.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    changePreference('q', page.querySelector('#card-search-query').value.trim());
    runSearch();
  });

  if (['q', 'game', 'language', 'set', 'number', 'rarity', 'variant', 'year'].some(k => params.has(k))) {
    runSearch();
  }
}
