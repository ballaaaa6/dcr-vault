import {createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {openCardHoloModal} from '../components/card-holo-modal.js';
import {catalogSelect} from '../components/catalog-select.js';
import {showToast} from '../components/toast.js';
import {addToWishlist, fetchCatalogFilters, fetchWishlist, removeFromWishlist, searchCatalogCards} from '../store/catalog.js';
import {bindCardTilt} from '../utils/card-spring.js';
import {DEPENDENT_FILTER_MAP, SEARCH_QUERY_FIELDS, filterEmptyMessage, initialFilterValue, resolveFilterChoices} from './card-search-filters.js';
import {cardIdentityKey, cardSearchPageMarkup, filterPrefix, filters, renderCatalogCard, renderCatalogEmpty} from './card-search-view.js';
import '../styles/card-search.css';

const PAGE_SIZE = 40;
let filterRoots = [];
let gridTiltBindings = [];
let activeQueryVersion = 0;

function destroyGridTilts() {
  gridTiltBindings.forEach(b => b.destroy());
  gridTiltBindings = [];
}

function syncGridTilts(ctx) {
  destroyGridTilts();
  if (ctx.page.dataset.layout === 'list') return;
  for (const stage of ctx.resultsEl.querySelectorAll('.catalog-card-media .holo-card-stage')) {
    gridTiltBindings.push(bindCardTilt(stage));
  }
}

export function unmountCardSearchFilters() {
  destroyGridTilts();
  filterRoots.forEach(root => root.unmount());
  filterRoots = [];
}

function currentFilterValue(field) {
  return document.getElementById(`${filterPrefix}-${field}`)?.value?.trim() || '';
}

async function filterOptions(field, query) {
  const cardType = currentFilterValue('card_type');
  const data = await fetchCatalogFilters({
    game: currentFilterValue('game'),
    language: currentFilterValue('language'),
    set: currentFilterValue('set'),
    cardType,
  });
  return resolveFilterChoices(data, field, cardType, query);
}

function mountFilters(page, params, onFilterChange) {
  for (const element of page.querySelectorAll('[data-card-filter]')) {
    const {cardFilter: field, label, placeholder} = element.dataset;
    const proxy = document.getElementById(`${filterPrefix}-${field}`);
    proxy.value = initialFilterValue(params, field);
    const root = createRoot(element);
    root.render(createElement(catalogSelect, {
      field, label, placeholder, maxLength: 120, optionsFor: filterOptions, idPrefix: filterPrefix,
      restricted: field !== 'number', initialValue: proxy.value,
      onEdit: () => onFilterChange(field, proxy.value),
      onBlur: () => { if (field === 'number') onFilterChange(field, proxy.value); },
      emptyMessage: filterEmptyMessage(field),
    }));
    filterRoots.push(root);
  }
}

function syncWishlistCheckboxes(key, checked, disabled = false) {
  const label = checked ? 'Remove from wishlist' : 'Save to wishlist';
  for (const input of document.querySelectorAll('input[data-wishlist-toggle]')) {
    if (input.dataset.wishlistToggle !== key) continue;
    input.checked = checked;
    input.disabled = disabled;
    input.setAttribute('aria-label', label);
  }
}

async function syncWishlistKeys(wishlistKeys) {
  try {
    const data = await fetchWishlist();
    wishlistKeys.clear();
    for (const item of data.items || []) wishlistKeys.add(cardIdentityKey(item));
    return data.items || [];
  } catch {
    return null;
  }
}

async function toggleWishlistCard(ctx, card) {
  const key = cardIdentityKey(card);
  const wasSaved = ctx.wishlistKeys.has(key);
  syncWishlistCheckboxes(key, !wasSaved, true);
  try {
    if (wasSaved) {
      await removeFromWishlist({id: card.id, game: card.game, cardUid: card.card_uid || card.cardUid, lang: card.lang});
      ctx.wishlistKeys.delete(key);
      if (ctx.isWishlist) {
        ctx.currentCards = ctx.currentCards.filter(item => cardIdentityKey(item) !== key);
        ctx.countEl.textContent = `${ctx.wishlistKeys.size} saved card${ctx.wishlistKeys.size === 1 ? '' : 's'}`;
        if (!ctx.currentCards.length) renderCatalogEmpty(ctx.resultsEl, 'Your wishlist is empty', 'Save cards from Card Search to keep track of them here.', {showBack: true});
        else {
          ctx.resultsEl.innerHTML = `<div class="catalog-grid">${ctx.currentCards.map((c, i) => renderCatalogCard(c, ctx.wishlistKeys, i)).join('')}</div>`;
          syncGridTilts(ctx);
        }
      }
      showToast('Removed from wishlist.', 'info');
      return false;
    }
    await addToWishlist(card);
    ctx.wishlistKeys.add(key);
    showToast('Saved to wishlist.', 'success');
    return true;
  } catch (err) {
    syncWishlistCheckboxes(key, wasSaved, false);
    if (String(err.message).toLowerCase().includes('sign-in')) {
      location.href = `/login?next=${encodeURIComponent(location.pathname + location.search)}`;
      return wasSaved;
    }
    showToast(err.message || 'Could not update wishlist.', 'error');
    return wasSaved;
  } finally {
    syncWishlistCheckboxes(key, ctx.wishlistKeys.has(key), false);
  }
}

async function loadWishlistView(ctx) {
  const items = await syncWishlistKeys(ctx.wishlistKeys);
  if (!items) return renderCatalogEmpty(ctx.resultsEl, 'Could not load wishlist', 'Please reload the page and try again.');
  ctx.countEl.textContent = `${items.length} saved card${items.length === 1 ? '' : 's'}`;
  if (!items.length) return renderCatalogEmpty(ctx.resultsEl, 'Your wishlist is empty', 'Save cards from Card Search to keep track of them here.', {showBack: true});
  ctx.cardsByKey.clear();
  items.forEach(item => ctx.cardsByKey.set(cardIdentityKey(item), item));
  ctx.currentCards = items;
  ctx.resultsEl.innerHTML = `<div class="catalog-grid">${items.map((c, i) => renderCatalogCard(c, ctx.wishlistKeys, i)).join('')}</div>`;
  syncGridTilts(ctx);
}

function buildSearchState(page) {
  return {
    q: page.querySelector('#card-search-query')?.value.trim() || '',
    game: currentFilterValue('game'), language: currentFilterValue('language'),
    set: currentFilterValue('set'), number: currentFilterValue('number'),
    rarity: currentFilterValue('rarity'), cardType: currentFilterValue('card_type'),
    subtype: currentFilterValue('subtype'), sort: page.querySelector('select')?.value || 'match',
  };
}

function renderSearchResults(ctx, data, append, runSearch) {
  ctx.currentTotal = data.total || 0;
  const incoming = data.cards || [];
  ctx.currentCards = append ? [...ctx.currentCards, ...incoming] : incoming;
  ctx.currentOffset = ctx.currentCards.length;
  if (!ctx.currentCards.length) {
    ctx.countEl.textContent = '0 cards found';
    return renderCatalogEmpty(ctx.resultsEl, 'No matching cards found', 'Try adjusting your search keywords or clearing a filter.');
  }
  ctx.cardsByKey.clear();
  ctx.currentCards.forEach(c => ctx.cardsByKey.set(cardIdentityKey(c), c));
  ctx.countEl.textContent = `Showing ${ctx.currentCards.length.toLocaleString()} of ${ctx.currentTotal.toLocaleString()} cards`;
  const hasMore = ctx.currentCards.length < ctx.currentTotal;
  ctx.resultsEl.innerHTML = `<div class="catalog-grid">${ctx.currentCards.map((c, i) => renderCatalogCard(c, ctx.wishlistKeys, i)).join('')}</div>
    ${hasMore ? '<div class="catalog-load-more"><button type="button" class="btn btn-ghost" id="catalog-load-more">Load more cards</button></div>' : ''}`;
  const loadMoreBtn = document.getElementById('catalog-load-more');
  if (loadMoreBtn) loadMoreBtn.addEventListener('click', () => { loadMoreBtn.disabled = true; loadMoreBtn.textContent = 'Loading…'; runSearch({append: true}); });
  syncGridTilts(ctx);
}

async function runCatalogSearch(ctx, {append = false} = {}) {
  const version = ++activeQueryVersion;
  const state = buildSearchState(ctx.page);
  if (!state.q && !state.game && !state.language && !state.set && !state.number && !state.rarity && !state.cardType && !state.subtype) {
    ctx.countEl.textContent = '';
    ctx.currentCards = [];
    return renderCatalogEmpty(ctx.resultsEl, 'Search the card catalog', 'Enter a card name, number, or set code, or choose a game filter to browse.');
  }
  if (!append) {
    ctx.currentOffset = 0;
    ctx.currentCards = [];
    ctx.countEl.textContent = 'Searching…';
    renderCatalogEmpty(ctx.resultsEl, 'Searching catalog…', 'Looking up matching cards.');
  }
  try {
    const [data] = await Promise.all([searchCatalogCards({...state, limit: PAGE_SIZE, offset: ctx.currentOffset}), append ? Promise.resolve() : syncWishlistKeys(ctx.wishlistKeys)]);
    if (version !== activeQueryVersion) return;
    renderSearchResults(ctx, data, append, opts => runCatalogSearch(ctx, opts));
  } catch (err) {
    if (version !== activeQueryVersion) return;
    ctx.countEl.textContent = '';
    renderCatalogEmpty(ctx.resultsEl, 'Catalog unavailable', err.message || 'Could not reach the card catalog.');
  }
}

function clearDependentFilters(fields) {
  let cleared = false;
  const current = new URLSearchParams(location.search);
  for (const field of fields) {
    const proxy = document.getElementById(`${filterPrefix}-${field}`);
    if (proxy?.value) { proxy.value = ''; cleared = true; }
    if (current.has(field)) { current.delete(field); cleared = true; }
  }
  if (cleared) {
    history.replaceState(history.state, '', current.size ? `/cards?${current}` : '/cards');
    window.dispatchEvent(new Event('intake-values-updated'));
  }
}

function bindCardSearchControls(ctx, params, changePreference) {
  const sort = ctx.page.querySelector('select');
  const more = ctx.page.querySelector('.card-search-more');
  const advanced = ctx.page.querySelector('#card-search-advanced');
  const showAdvanced = open => { advanced.hidden = !open; more.setAttribute('aria-expanded', String(open)); };
  showAdvanced(filters.slice(3).some(([field]) => Boolean(initialFilterValue(params, field))));
  more.addEventListener('click', () => showAdvanced(advanced.hidden));
  if (sort) sort.addEventListener('change', () => { changePreference('sort', sort.value); runCatalogSearch(ctx); });
  ctx.page.querySelector('.search-clear').addEventListener('click', () => {
    const input = ctx.page.querySelector('#card-search-query');
    if (input) input.value = '';
    changePreference('q', '');
    runCatalogSearch(ctx);
  });
  ctx.page.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    changePreference('q', ctx.page.querySelector('#card-search-query').value.trim());
    runCatalogSearch(ctx);
  });
}

function setupLayoutControls(page, isWishlist, params, onLayoutChange) {
  const buttons = page.querySelectorAll('[data-card-layout]');
  const choose = layout => {
    page.dataset.layout = layout;
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.cardLayout === layout)));
  };
  choose(params.get('view') === 'list' ? 'list' : 'grid');
  const changePreference = (key, value) => {
    const current = new URLSearchParams(location.search);
    if (value) current.set(key, value); else current.delete(key);
    const base = isWishlist ? '/cards/wishlist' : '/cards';
    history.replaceState(history.state, '', current.size ? `${base}?${current}` : base);
  };
  buttons.forEach(button => button.addEventListener('click', () => {
    choose(button.dataset.cardLayout);
    changePreference('view', button.dataset.cardLayout);
    onLayoutChange();
  }));
  return changePreference;
}

export function cardSearchPage(options) {
  return cardSearchPageMarkup(options);
}

export function initializeCardSearch() {
  const page = document.querySelector('.card-search-page');
  if (!page) return;
  const isWishlist = page.dataset.wishlist === 'true';
  const params = new URLSearchParams(location.search);
  const ctx = {
    page, isWishlist, resultsEl: document.getElementById('card-search-results'), countEl: document.getElementById('card-search-count'),
    cardsByKey: new Map(), wishlistKeys: new Set(), currentCards: [], currentOffset: 0, currentTotal: 0,
  };
  const changePreference = setupLayoutControls(page, isWishlist, params, () => syncGridTilts(ctx));
  ctx.resultsEl.addEventListener('change', event => {
    const input = event.target.closest('input[data-wishlist-toggle]');
    const cardEl = input?.closest('[data-card-index]');
    const idx = cardEl ? Number.parseInt(cardEl.dataset.cardIndex, 10) : -1;
    const card = Number.isInteger(idx) && ctx.currentCards[idx] ? ctx.currentCards[idx] : input && ctx.cardsByKey.get(input.dataset.wishlistToggle);
    if (card) toggleWishlistCard(ctx, card);
  });
  ctx.resultsEl.addEventListener('click', event => {
    const trigger = event.target.closest('[data-card-inspect]');
    const index = trigger ? Number.parseInt(trigger.dataset.cardInspect, 10) : -1;
    if (!Number.isInteger(index) || index < 0 || index >= ctx.currentCards.length) return;
    const originEl = trigger.querySelector('.holo-card-stage') || trigger;
    openCardHoloModal({
      cards: ctx.currentCards,
      initialIndex: index,
      wishlistKeys: ctx.wishlistKeys,
      originRect: originEl.getBoundingClientRect(),
      onToggleWishlist: card => toggleWishlistCard(ctx, card),
    });
  });
  if (isWishlist) return void loadWishlistView(ctx);
  const onFilterChange = (key, value) => {
    changePreference(key, value);
    if (key === 'card_type') changePreference('variant', '');
    if (DEPENDENT_FILTER_MAP[key]) clearDependentFilters(DEPENDENT_FILTER_MAP[key]);
    fetchCatalogFilters({game: currentFilterValue('game'), language: currentFilterValue('language'), set: currentFilterValue('set'), cardType: currentFilterValue('card_type')}).catch(() => {});
    runCatalogSearch(ctx);
  };
  fetchCatalogFilters().catch(() => {});
  mountFilters(page, params, onFilterChange);
  bindCardSearchControls(ctx, params, changePreference);
  if ([...SEARCH_QUERY_FIELDS, 'variant'].some(k => params.has(k))) runCatalogSearch(ctx);
}
