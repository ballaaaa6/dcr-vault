import {heartCheckbox} from './heart-checkbox.js';
import {cardIdentityKey} from '../pages/card-search-view.js';
import {resolveCardBack} from '../utils/card-back-resolver.js';
import {resolveHoloEffect} from '../utils/card-holo-rarity.js';
import {catalogImageUrl} from '../utils/catalog-image.js';
import {escapeHTML} from '../utils/format.js';
import '../styles/card-holo-effects.css';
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

function resetStageTilt(stage) {
  stage.classList.remove('is-interacting');
  const vars = {
    '--pointer-x': '50%',
    '--pointer-y': '50%',
    '--pointer-from-center': '0',
    '--pointer-from-top': '0.5',
    '--pointer-from-left': '0.5',
    '--background-x': '50%',
    '--background-y': '50%',
    '--rotate-x': '0deg',
    '--rotate-y': '0deg',
    '--card-opacity': '0',
  };
  for (const [prop, val] of Object.entries(vars)) stage.style.setProperty(prop, val);
}

function updateStageTilt(stage, event) {
  const rect = stage.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  stage.classList.add('is-interacting');
  const x = Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100));
  const y = Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100));
  const fromCenter = Math.min(1, Math.hypot((x - 50) / 50, (y - 50) / 50));
  const vars = {
    '--pointer-x': `${x.toFixed(2)}%`,
    '--pointer-y': `${y.toFixed(2)}%`,
    '--pointer-from-center': fromCenter.toFixed(3),
    '--pointer-from-top': (y / 100).toFixed(3),
    '--pointer-from-left': (x / 100).toFixed(3),
    '--background-x': `${(37 + (x / 100) * 26).toFixed(2)}%`,
    '--background-y': `${(33 + (y / 100) * 34).toFixed(2)}%`,
    '--rotate-x': `${(((x - 50) / 50) * 14).toFixed(2)}deg`,
    '--rotate-y': `${(((y - 50) / 50) * -14).toFixed(2)}deg`,
    '--card-opacity': '1',
  };
  for (const [prop, val] of Object.entries(vars)) stage.style.setProperty(prop, val);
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

export function openCardHoloModal({cards, initialIndex = 0, wishlistKeys, onToggleWishlist}) {
  if (!Array.isArray(cards) || !cards.length) return;
  document.querySelector('.card-holo-dialog')?.remove();

  let currentIndex = Math.max(0, Math.min(cards.length - 1, initialIndex));
  const dialog = document.createElement('dialog');
  dialog.className = 'content-dialog card-holo-dialog';
  dialog.setAttribute('aria-labelledby', 'holo-modal-title');

  const render = () => {
    dialog.innerHTML = renderModalContent(cards[currentIndex], currentIndex, cards.length, wishlistKeys);
    const stage = dialog.querySelector('.holo-card-stage');
    if (stage) {
      stage.addEventListener('pointermove', e => updateStageTilt(stage, e));
      stage.addEventListener('pointerleave', () => resetStageTilt(stage));
    }
  };

  dialog.addEventListener('click', event => {
    if (event.target === dialog || event.target.closest('.dialog-close')) return dialog.close();
    if (event.target.closest('[data-holo-flip]')) return toggleFlip(dialog);
    if (event.target.closest('[data-holo-prev]') && currentIndex > 0) { currentIndex -= 1; render(); }
    if (event.target.closest('[data-holo-next]') && currentIndex < cards.length - 1) { currentIndex += 1; render(); }
  });

  dialog.addEventListener('change', async event => {
    const input = event.target.closest('input[data-wishlist-toggle]');
    if (!input) return;
    const saved = await onToggleWishlist(cards[currentIndex], input);
    const label = dialog.querySelector('[data-holo-wishlist-text]');
    if (label && typeof saved === 'boolean') label.textContent = saved ? 'Saved in wishlist' : 'Save to wishlist';
  });

  const onKeyDown = event => {
    if (event.target?.matches('input, textarea, select')) return;
    if (event.key === 'ArrowLeft' && currentIndex > 0) { event.preventDefault(); currentIndex -= 1; render(); }
    else if (event.key === 'ArrowRight' && currentIndex < cards.length - 1) { event.preventDefault(); currentIndex += 1; render(); }
    else if (event.key === 'f' || event.key === 'F') { event.preventDefault(); toggleFlip(dialog); }
  };

  dialog.addEventListener('close', () => {
    document.removeEventListener('keydown', onKeyDown);
    dialog.remove();
  });

  document.body.append(dialog);
  render();
  document.addEventListener('keydown', onKeyDown);
  dialog.showModal();
}
