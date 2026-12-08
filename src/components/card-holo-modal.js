import {pacmanPagination, initializePacmanPagination, selectPacmanPage} from './pacman-pagination.js';
import {cardDetailRows} from '../utils/catalog-card-details.js';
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

function cardMetaValues(card) {
  const title = card.name_en || card.nameEn || card.name || 'Untitled Card';
  const local = card.name || '';
  const subtitle = local && local !== title ? local : '';
  const rarity = card.rarity_en || card.rarity || '';
  return {
    title,
    subtitle,
    rarity,
    imgUrl: catalogImageUrl(card.img_url || card.imgUrl || ''),
  };
}

function specRow(label, value) {
  return `<div class="holo-specs-item"><dt>${escapeHTML(label)}</dt><dd>${escapeHTML(value)}</dd></div>`;
}

function renderModalContent(card, index, total, wishlistKeys) {
  const meta = cardMetaValues(card);
  const tier = resolveRarityTier(card);
  const back = resolveCardBack(card);
  const key = cardIdentityKey(card);
  const saved = wishlistKeys.has(key);
  const frontMarkup = meta.imgUrl
    ? `<img src="${escapeHTML(meta.imgUrl)}" alt="${escapeHTML(meta.title)}" referrerpolicy="no-referrer" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'holo-card-placeholder',textContent:'No image'}))">`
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
        <div class="holo-heading-row">
          <h2 id="holo-modal-title" class="holo-card-title">${escapeHTML(meta.title)}</h2>
          ${meta.rarity ? `<span class="catalog-rarity-badge" data-rarity-tier="${escapeHTML(tier)}">${escapeHTML(meta.rarity)}</span>` : ''}
          <label class="holo-wishlist-toggle">
            ${heartCheckbox(`data-wishlist-toggle="${escapeHTML(key)}" aria-label="${saved ? 'Remove from wishlist' : 'Save to wishlist'}"${saved ? ' checked' : ''}`)}
          </label>
        </div>
        ${meta.subtitle ? `<p class="holo-card-subtitle">${escapeHTML(meta.subtitle)}</p>` : ''}
        <dl class="holo-specs-grid">
          ${cardDetailRows(card).map(([label, value]) => specRow(label, value)).join('')}
        </dl>
        <div class="holo-nav-row">
          ${pacmanPagination(total, index, 'Card navigation', 'Card')}
          <span class="holo-nav-counter">${index + 1} / ${total}</span>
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

function attachModalListeners(dialog, state, onToggleWishlist) {
  dialog.addEventListener('click', event => {
    if (event.target === dialog || event.target.closest('.dialog-close')) return dialog.close();
    if (event.target.closest('[data-holo-flip]')) return toggleFlip(dialog);
  });
  dialog.addEventListener('change', async event => {
    const input = event.target.closest('input[data-wishlist-toggle]');
    if (!input) return;
    await onToggleWishlist(state.cards[state.index], input);
  });
  return event => {
    if (event.target?.matches('input, textarea, select')) return;
    if (event.key === 'ArrowLeft' && state.index > 0) { event.preventDefault(); state.index -= 1; state.render(false); }
    else if (event.key === 'ArrowRight' && state.index < state.cards.length - 1) { event.preventDefault(); state.index += 1; state.render(false); }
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

export function openCardHoloModal({cards, initialIndex = 0, wishlistKeys, originRect = null, onToggleWishlist}) {
  if (!Array.isArray(cards) || !cards.length) return;
  document.querySelector('.card-holo-dialog')?.remove();

  let activeTilt = null;
  let activeEntrance = null;
  const dialog = document.createElement('dialog');
  dialog.className = 'content-dialog card-holo-dialog';
  dialog.setAttribute('aria-labelledby', 'holo-modal-title');

  const cleanupMotion = () => {
    activeEntrance?.stop();
    activeEntrance = null;
    activeTilt?.destroy();
    activeTilt = null;
  };

  const state = {
    cards,
    isOpen: () => dialog.open,
    updateDetails(card) {
      const grid = dialog.querySelector('.holo-specs-grid');
      if (grid) grid.innerHTML = cardDetailRows(card).map(([label, value]) => specRow(label, value)).join('');
    },
    index: Math.max(0, Math.min(cards.length - 1, initialIndex)),
    render(useOrigin = false) {
      cleanupMotion();
      const nav = dialog.querySelector('.pacman-pagination-wrap');
      dialog.innerHTML = renderModalContent(cards[state.index], state.index, cards.length, wishlistKeys);
      if (nav) {
        dialog.querySelector('.pacman-pagination-wrap')?.replaceWith(nav);
        selectPacmanPage(nav, state.index);
      } else {
        initializePacmanPagination(dialog.querySelector('.pacman-pagination-wrap'), index => { state.index = index; state.render(false); });
      }
      if (cards[state.index].id && !cards[state.index]._catalogChecked) hydrateWishlistCard(state, cards[state.index]);
      const stage = dialog.querySelector('.holo-card-stage');
      if (stage) {
        activeTilt = bindCardTilt(stage);
        if (useOrigin && originRect) activeEntrance = animatePopoverEntrance(dialog, stage, activeTilt, originRect);
      }
    },
  };

  const onKeyDown = attachModalListeners(dialog, state, onToggleWishlist);
  dialog.addEventListener('close', () => {
    cleanupMotion();
    document.removeEventListener('keydown', onKeyDown);
    dialog.remove();
  });

  document.body.append(dialog);
  document.addEventListener('keydown', onKeyDown);
  dialog.showModal();
  state.render(Boolean(originRect));
}
