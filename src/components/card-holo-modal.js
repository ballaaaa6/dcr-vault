import {heartCheckbox} from './heart-checkbox.js';
import {cardIdentityKey} from '../pages/card-search-view.js';
import {resolveCardBack} from '../utils/card-back-resolver.js';
import {resolveHoloEffect} from '../utils/card-holo-rarity.js';
import {SPRING_PRESETS, bindCardTilt, clamp, createSpring, round} from '../utils/card-spring.js';
import {catalogImageUrl} from '../utils/catalog-image.js';
import {escapeHTML} from '../utils/format.js';
import '../styles/card-holo-effects.css';
import '../styles/card-holo-rarities.css';
import '../styles/card-holo-rarities-extra.css';
import '../styles/card-holo-modal.css';

function cardMetaValues(card) {
  const title = card.name_en || card.nameEn || card.name || 'Untitled Card';
  const local = card.name || '';
  const subtitle = local && local !== title ? local : '';
  const setLabel = card.set_display_en || card.set_display || card.setDisplay || card.set_name_en || card.set_name || card.setName || card.set_code || card.setCode || '—';
  const number = card.card_no || card.cardNo || card.collector_no || '';
  const game = card.game_name || card.gameName || card.game || 'Card';
  const lang = card.language_name || (card.lang ? card.lang.toUpperCase() : '');
  const rarity = card.rarity_en || card.rarity || 'Common';
  return {
    title,
    subtitle,
    setLabel,
    number: number ? `#${number}` : '—',
    year: card.year || '—',
    cardType: card.card_type_en || card.card_type || card.cardType || '—',
    subtype: card.subtype_en || card.subtype || '—',
    gameLang: lang ? `${game} · ${lang}` : game,
    rarity,
    imgUrl: catalogImageUrl(card.img_url || card.imgUrl || ''),
  };
}

function specRow(label, value) {
  return `<div class="holo-specs-item"><dt>${escapeHTML(label)}</dt><dd>${escapeHTML(value)}</dd></div>`;
}

function renderModalContent(card, index, total, wishlistKeys) {
  const meta = cardMetaValues(card);
  const holo = resolveHoloEffect(card);
  const back = resolveCardBack(card);
  const key = cardIdentityKey(card);
  const saved = wishlistKeys.has(key);
  const frontMarkup = meta.imgUrl
    ? `<img src="${escapeHTML(meta.imgUrl)}" alt="${escapeHTML(meta.title)}" referrerpolicy="no-referrer" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'holo-card-placeholder',textContent:'No image'}))">`
    : '<div class="holo-card-placeholder">No image</div>';

  return `<button type="button" class="dialog-close content-dialog__close" aria-label="Close card inspector">×</button>
    <div class="content-dialog__panel card-holo-panel">
      <div class="card-holo-stage-col">
        <div class="holo-card-stage" data-holo="${escapeHTML(holo.effect)}">
          <div class="holo-card-rotator">
            <div class="holo-card-front">${frontMarkup}<div class="holo-card-shine"></div><div class="holo-card-glare"></div></div>
            <div class="holo-card-back"><img src="${escapeHTML(back.src)}" alt="${escapeHTML(back.label)}" referrerpolicy="no-referrer"><div class="holo-card-glare"></div></div>
          </div>
        </div>
        <div class="holo-stage-controls">
          <button type="button" class="btn btn-ghost holo-flip-btn" data-holo-flip aria-pressed="false">Flip card</button>
          <span class="holo-effect-badge" data-holo-badge data-front-label="${escapeHTML(holo.label)}" data-back-label="${escapeHTML(back.label)}">${escapeHTML(holo.label)}</span>
        </div>
      </div>
      <div class="card-holo-details-col">
        <div class="holo-meta-top">${escapeHTML(meta.gameLang)}</div>
        <h2 id="holo-modal-title" class="holo-card-title">${escapeHTML(meta.title)}</h2>
        ${meta.subtitle ? `<p class="holo-card-subtitle">${escapeHTML(meta.subtitle)}</p>` : ''}
        <div class="holo-badges-row">
          <span class="catalog-rarity-badge" data-rarity-tier="${escapeHTML(holo.tier)}">${escapeHTML(meta.rarity)}</span>
          <span class="holo-effect-name">${escapeHTML(holo.label)}</span>
        </div>
        <dl class="holo-specs-grid">
          ${specRow('Set', meta.setLabel)}${specRow('Card Number', meta.number)}
          ${specRow('Year', meta.year)}${specRow('Card Type', meta.cardType)}${specRow('Subtype', meta.subtype)}
        </dl>
        <div class="holo-wishlist-row">
          <label class="holo-wishlist-toggle">
            ${heartCheckbox(`data-wishlist-toggle="${escapeHTML(key)}" aria-label="${saved ? 'Remove from wishlist' : 'Save to wishlist'}"${saved ? ' checked' : ''}`)}
            <span data-holo-wishlist-text>${saved ? 'Saved in wishlist' : 'Save to wishlist'}</span>
          </label>
        </div>
        <div class="holo-nav-row">
          <button type="button" class="btn btn-ghost" data-holo-prev ${index <= 0 ? 'disabled' : ''}>Previous</button>
          <span class="holo-nav-counter">${index + 1} / ${total}</span>
          <button type="button" class="btn btn-ghost" data-holo-next ${index >= total - 1 ? 'disabled' : ''}>Next</button>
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
  const badge = dialog.querySelector('[data-holo-badge]');
  if (!rotator || !flipBtn || !badge) return;
  const flipped = rotator.classList.toggle('is-flipped');
  flipBtn.setAttribute('aria-pressed', String(flipped));
  flipBtn.textContent = flipped ? 'Show front' : 'Flip card';
  badge.textContent = flipped ? badge.dataset.backLabel : badge.dataset.frontLabel;
}

function attachModalListeners(dialog, state, onToggleWishlist) {
  dialog.addEventListener('click', event => {
    if (event.target === dialog || event.target.closest('.dialog-close')) return dialog.close();
    if (event.target.closest('[data-holo-flip]')) return toggleFlip(dialog);
    if (event.target.closest('[data-holo-prev]') && state.index > 0) { state.index -= 1; state.render(false); }
    if (event.target.closest('[data-holo-next]') && state.index < state.cards.length - 1) { state.index += 1; state.render(false); }
  });
  dialog.addEventListener('change', async event => {
    const input = event.target.closest('input[data-wishlist-toggle]');
    if (!input) return;
    const saved = await onToggleWishlist(state.cards[state.index], input);
    const label = dialog.querySelector('[data-holo-wishlist-text]');
    if (label && typeof saved === 'boolean') label.textContent = saved ? 'Saved in wishlist' : 'Save to wishlist';
  });
  return event => {
    if (event.target?.matches('input, textarea, select')) return;
    if (event.key === 'ArrowLeft' && state.index > 0) { event.preventDefault(); state.index -= 1; state.render(false); }
    else if (event.key === 'ArrowRight' && state.index < state.cards.length - 1) { event.preventDefault(); state.index += 1; state.render(false); }
    else if (event.key === 'f' || event.key === 'F') { event.preventDefault(); toggleFlip(dialog); }
  };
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
    index: Math.max(0, Math.min(cards.length - 1, initialIndex)),
    render(useOrigin = false) {
      cleanupMotion();
      dialog.innerHTML = renderModalContent(cards[state.index], state.index, cards.length, wishlistKeys);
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
