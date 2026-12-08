import {pacmanPagination, initializePacmanPagination, selectPacmanPage} from './pacman-pagination.js';
import {cornerSwitchIcon, animateCornerSwitch} from './corner-switch.js';
import {cardHeadingMeta, cardOverviewItems, cardDetailsPage} from '../utils/catalog-card-details.js';
import {searchCatalogCards} from '../store/catalog.js';
import {heartCheckbox} from './heart-checkbox.js';
import {cardIdentityKey} from '../pages/card-search-view.js';
import {resolveCardBack} from '../utils/card-back-resolver.js';
import {resolveRarityTier} from '../utils/card-holo-rarity.js';
import {SPRING_PRESETS, bindCardTilt, clamp, createSpring, round} from '../utils/card-spring.js';
import {catalogImageUrl} from '../utils/catalog-image.js';
import {escapeHTML} from '../utils/format.js';
import '../styles/card-holo-effects.css';
import '../styles/card-holo-modal.css';

function renderLangToggle(toggle, langMode) {
  if (!toggle) return '';
  const localActive = langMode !== 'en';
  return `<div class="holo-lang-toggle" role="group" aria-label="Card text language">
    <button type="button" class="holo-lang-btn${localActive ? ' is-active' : ''}" data-holo-lang="local" aria-pressed="${localActive}">${escapeHTML(toggle.localCode)}</button>
    <button type="button" class="holo-lang-btn${localActive ? '' : ' is-active'}" data-holo-lang="en" aria-pressed="${!localActive}">${escapeHTML(toggle.enCode)}</button>
  </div>`;
}

function renderHeadingBlock(card, langMode, wishlistKeys) {
  const meta = cardHeadingMeta(card, langMode);
  const tier = resolveRarityTier(card);
  const key = cardIdentityKey(card);
  const saved = wishlistKeys.has(key);
  return `<div class="holo-heading-block">
    <div class="holo-heading-row">
      <h2 id="holo-modal-title" class="holo-card-title">${escapeHTML(meta.title)}</h2>
      ${meta.rarity ? `<span class="catalog-rarity-badge" data-rarity-tier="${escapeHTML(tier)}">${escapeHTML(meta.rarity)}</span>` : ''}
      ${renderLangToggle(meta.toggle, langMode)}
      <label class="holo-wishlist-toggle">
        ${heartCheckbox(`data-wishlist-toggle="${escapeHTML(key)}" aria-label="${saved ? 'Remove from wishlist' : 'Save to wishlist'}"${saved ? ' checked' : ''}`)}
      </label>
    </div>
    ${meta.subtitle ? `<p class="holo-card-subtitle">${escapeHTML(meta.subtitle)}</p>` : ''}
  </div>`;
}

function specRow(item) {
  return `<div class="holo-specs-item${item.fullWidth ? ' is-full' : ''}"><dt>${escapeHTML(item.label)}</dt><dd>${escapeHTML(item.value)}</dd></div>`;
}

function statChip(stat) {
  return `<div class="holo-stat-chip"><dt>${escapeHTML(stat.label)}</dt><dd>${escapeHTML(stat.value)}</dd></div>`;
}

function textEntryMarkup(entry) {
  const badge = entry.kind ? `<span class="holo-text-kind" data-text-kind="${escapeHTML(entry.kind.toLowerCase())}">${escapeHTML(entry.kind)}</span>` : '';
  const heading = entry.heading ? `<span class="holo-text-heading">${escapeHTML(entry.heading)}</span>` : '';
  const headRow = badge || heading ? `<div class="holo-text-head">${badge}${heading}</div>` : '';
  const body = entry.body ? `<p class="holo-text-body">${escapeHTML(entry.body)}</p>` : '';
  return `<div class="holo-text-entry">${headRow}${body}</div>`;
}

function renderDetailsZone(details) {
  const stats = details.stats.length ? `<dl class="holo-stats-grid">${details.stats.map(statChip).join('')}</dl>` : '';
  const text = details.textEntries.length ? `<div class="holo-text-zone">${details.textEntries.map(textEntryMarkup).join('')}</div>` : '';
  const flavor = details.flavorText ? `<p class="holo-flavor-text">${escapeHTML(details.flavorText)}</p>` : '';
  return `${stats}${text}${flavor}`;
}

function renderSpecsPanel(card, langMode, page) {
  const overview = cardOverviewItems(card, langMode);
  const details = cardDetailsPage(card, langMode);
  const activePage = details.hasContent && page === 2 ? 2 : 1;
  const switchBtn = details.hasContent
    ? `<button type="button" class="corner-switch holo-specs-switch" data-holo-page-switch aria-label="${activePage === 2 ? 'Show card overview' : 'Show card details'}" aria-pressed="${activePage === 2}">${cornerSwitchIcon()}</button>`
    : '';
  const detailsMarkup = details.hasContent
    ? `<div class="holo-specs-page holo-specs-page--details"${activePage === 1 ? ' hidden' : ''}>${renderDetailsZone(details)}</div>`
    : '';
  return `<div class="holo-specs-panel${details.hasContent ? ' has-page-switch' : ''}">
    ${switchBtn}
    <dl class="holo-specs-grid holo-specs-page holo-specs-page--overview${activePage === 2 ? ' is-hidden' : ''}"${activePage === 2 ? ' aria-hidden="true" inert' : ''}>
      ${overview.map(specRow).join('')}
    </dl>
    ${detailsMarkup}
  </div>`;
}

function renderModalContent(card, state, wishlistKeys) {
  const meta = cardHeadingMeta(card, state.langMode);
  const imgUrl = catalogImageUrl(card.img_url || card.imgUrl || '');
  const back = resolveCardBack(card);
  const frontMarkup = imgUrl
    ? `<img src="${escapeHTML(imgUrl)}" alt="${escapeHTML(meta.title)}" referrerpolicy="no-referrer" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'holo-card-placeholder',textContent:'No image'}))">`
    : '<div class="holo-card-placeholder">No image</div>';

  return `<button type="button" class="dialog-close content-dialog__close" aria-label="Close card inspector">×</button>
    <div class="content-dialog__panel card-holo-panel">
      <div class="card-holo-stage-col">
        <div class="holo-card-stage">
          <div class="holo-card-rotator">
            <div class="holo-card-front">${frontMarkup}</div>
            <div class="holo-card-back"><img src="${escapeHTML(back.src)}" alt="${escapeHTML(back.label)}" referrerpolicy="no-referrer"></div>
          </div>
        </div>
        <div class="holo-stage-controls">
          <button type="button" class="btn btn-ghost holo-flip-btn" data-holo-flip aria-pressed="false">Flip card</button>
        </div>
      </div>
      <div class="card-holo-details-col">
        ${renderHeadingBlock(card, state.langMode, wishlistKeys)}
        ${renderSpecsPanel(card, state.langMode, state.page)}
        <div class="holo-nav-row">
          ${pacmanPagination(state.cards.length, state.index, 'Card navigation', 'Card')}
          <span class="holo-nav-counter">${state.index + 1} / ${state.cards.length}</span>
        </div>
      </div>
    </div>`;
}

function animatePopoverEntrance(dialog, stage, tilt, originRect) {
  if (!originRect?.width || !originRect?.height) return null;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return null;
  const targetRect = stage.getBoundingClientRect();
  if (!targetRect.width || !targetRect.height) return null;

  const startX = (originRect.left + originRect.width / 2) - (targetRect.left + targetRect.width / 2);
  const startY = (originRect.top + originRect.height / 2) - (targetRect.top + targetRect.height / 2);
  const startScale = Math.min(originRect.width / targetRect.width, originRect.height / targetRect.height);
  const detailsCol = dialog.querySelector('.card-holo-details-col');
  const controlsCol = dialog.querySelector('.holo-stage-controls');

  const spring = createSpring(
    {x: startX, y: startY, scale: startScale, spin: -360, detailsOpacity: 0},
    SPRING_PRESETS.popover
  );
  const unsub = spring.subscribe(val => {
    stage.style.setProperty('--translate-x', `${round(val.x, 2)}px`);
    stage.style.setProperty('--translate-y', `${round(val.y, 2)}px`);
    stage.style.setProperty('--card-scale', `${round(val.scale, 4)}`);
    tilt.setRotateDelta({x: val.spin, y: 0});
    const opacity = String(clamp(val.detailsOpacity, 0, 1));
    if (detailsCol) detailsCol.style.opacity = opacity;
    if (controlsCol) controlsCol.style.opacity = opacity;
  });
  spring.set({x: 0, y: 0, scale: 1, spin: 0, detailsOpacity: 1});
  return {stop() { unsub(); spring.stop(); }};
}

function toggleFlip(dialog) {
  const rotator = dialog.querySelector('.holo-card-rotator');
  const flipBtn = dialog.querySelector('[data-holo-flip]');
  if (!rotator || !flipBtn) return;
  const flipped = rotator.classList.toggle('is-flipped');
  flipBtn.setAttribute('aria-pressed', String(flipped));
  flipBtn.textContent = flipped ? 'Show front' : 'Flip card';
}

function toggleSpecsPage(dialog, state, switchBtn) {
  const overview = dialog.querySelector('.holo-specs-page--overview');
  const details = dialog.querySelector('.holo-specs-page--details');
  if (!overview || !details) return;
  state.page = state.page === 1 ? 2 : 1;
  const showDetails = state.page === 2;
  overview.classList.toggle('is-hidden', showDetails);
  overview.toggleAttribute('inert', showDetails);
  if (showDetails) overview.setAttribute('aria-hidden', 'true');
  else overview.removeAttribute('aria-hidden');
  details.hidden = !showDetails;
  if (showDetails) details.scrollTop = 0;
  switchBtn.setAttribute('aria-pressed', String(showDetails));
  switchBtn.setAttribute('aria-label', showDetails ? 'Show card overview' : 'Show card details');
  animateCornerSwitch(switchBtn);
}

function attachModalListeners(dialog, state, onToggleWishlist) {
  dialog.addEventListener('click', event => {
    if (event.target === dialog || event.target.closest('.dialog-close')) return dialog.close();
    if (event.target.closest('[data-holo-flip]')) return toggleFlip(dialog);
    const switchBtn = event.target.closest('[data-holo-page-switch]');
    if (switchBtn) return toggleSpecsPage(dialog, state, switchBtn);
    const langBtn = event.target.closest('[data-holo-lang]');
    if (langBtn) {
      const nextLang = langBtn.dataset.holoLang === 'en' ? 'en' : 'local';
      if (state.langMode !== nextLang) { state.langMode = nextLang; state.updateDetails(state.cards[state.index]); }
    }
  });
  dialog.addEventListener('change', async event => {
    const input = event.target.closest('input[data-wishlist-toggle]');
    if (!input) return;
    await onToggleWishlist(state.cards[state.index], input);
  });
  return event => {
    if (event.target?.matches('input, textarea, select')) return;
    if (event.key === 'ArrowLeft' && state.index > 0) { event.preventDefault(); state.goTo(state.index - 1); }
    else if (event.key === 'ArrowRight' && state.index < state.cards.length - 1) { event.preventDefault(); state.goTo(state.index + 1); }
    else if (event.key === 'f' || event.key === 'F') { event.preventDefault(); toggleFlip(dialog); }
  };
}

async function hydrateWishlistCard(state, card) {
  card._catalogChecked = true;
  try {
    let offset = 0;
    while (true) {
      const data = await searchCatalogCards({q: card.name, game: card.game, language: card.lang, number: card.cardNo, limit: 100, offset});
      const items = data.cards || [];
      const match = items.find(item => cardIdentityKey(item) === cardIdentityKey(card));
      if (match) {
        Object.assign(card, match);
        if (state.isOpen() && state.cards[state.index] === card) state.updateDetails(card);
        return;
      }
      offset += items.length;
      if (!items.length || offset >= data.total) return;
    }
  } catch { /* Keep the saved details if the catalog is unavailable. */ }
}

function createModalState(dialog, cards, initialIndex, wishlistKeys, originRect, motion) {
  const state = {
    cards,
    index: Math.max(0, Math.min(cards.length - 1, initialIndex)),
    langMode: 'local',
    page: 1,
    isOpen: () => dialog.open,
    goTo(nextIndex) {
      state.index = nextIndex;
      state.langMode = 'local';
      state.page = 1;
      state.render(false);
    },
    updateDetails(card) {
      if (!cardDetailsPage(card, state.langMode).hasContent) state.page = 1;
      const heading = dialog.querySelector('.holo-heading-block');
      if (heading) heading.outerHTML = renderHeadingBlock(card, state.langMode, wishlistKeys);
      const panel = dialog.querySelector('.holo-specs-panel');
      if (panel) panel.outerHTML = renderSpecsPanel(card, state.langMode, state.page);
    },
    render(useOrigin = false) {
      motion.cleanup();
      const nav = dialog.querySelector('.pacman-pagination-wrap');
      dialog.innerHTML = renderModalContent(cards[state.index], state, wishlistKeys);
      if (nav) {
        dialog.querySelector('.pacman-pagination-wrap')?.replaceWith(nav);
        selectPacmanPage(nav, state.index);
      } else {
        initializePacmanPagination(dialog.querySelector('.pacman-pagination-wrap'), index => state.goTo(index));
      }
      if (cards[state.index].id && !cards[state.index]._catalogChecked) hydrateWishlistCard(state, cards[state.index]);
      const stage = dialog.querySelector('.holo-card-stage');
      if (stage) motion.bindStage(dialog, stage, useOrigin ? originRect : null);
    },
  };
  return state;
}

export function openCardHoloModal({cards, initialIndex = 0, wishlistKeys, originRect = null, onToggleWishlist}) {
  if (!Array.isArray(cards) || !cards.length) return;
  document.querySelector('.card-holo-dialog')?.remove();

  let activeTilt = null;
  let activeEntrance = null;
  const dialog = document.createElement('dialog');
  dialog.className = 'content-dialog card-holo-dialog';
  dialog.setAttribute('aria-labelledby', 'holo-modal-title');

  const motion = {
    cleanup() {
      activeEntrance?.stop();
      activeEntrance = null;
      activeTilt?.destroy();
      activeTilt = null;
    },
    bindStage(targetDialog, stage, rect) {
      activeTilt = bindCardTilt(stage);
      if (rect) activeEntrance = animatePopoverEntrance(targetDialog, stage, activeTilt, rect);
    },
  };

  const state = createModalState(dialog, cards, initialIndex, wishlistKeys, originRect, motion);
  const onKeyDown = attachModalListeners(dialog, state, onToggleWishlist);
  dialog.addEventListener('close', () => {
    motion.cleanup();
    document.removeEventListener('keydown', onKeyDown);
    dialog.remove();
  });

  document.body.append(dialog);
  document.addEventListener('keydown', onKeyDown);
  dialog.showModal();
  state.render(Boolean(originRect));
}
