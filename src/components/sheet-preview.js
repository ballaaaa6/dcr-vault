import {escapeHTML as esc} from '../utils/format.js';

// Change to "scroll" to restore the original vertically scrolling preview.
const sheetPreviewMode = 'pages';

export function sheetPreviewMarkup(sheets) {
  const paged = sheetPreviewMode === 'pages';
  const pairs = sheets.map((sheet, index) => paged && index ? sheet.replace('class="sheet-preview-pair"', 'class="sheet-preview-pair" hidden') : sheet).join('');
  const controls = sheets.length > 1 && paged ? `<nav class="sheet-pagination-wrap" aria-label="Sheet pages"><div class="sheet-pagination">${sheets.map((_, index) => `<button type="button" class="sheet-pagination-dot" data-sheet-index="${index}" aria-label="Sheet ${index + 1}" ${index === 0 ? 'aria-current="page"' : ''}>${index === 0 ? '<span class="sheet-pacman" aria-hidden="true"></span>' : ''}</button>`).join('')}</div></nav>` : '';
  return `<div class="sheet-preview-pages ${paged ? 'sheet-preview-paged' : ''}">${pairs}</div>${controls}`;
}

export function sheetPreviewSide(labels, side, sheet, background) {
  const items = labels.map((label, index) => {
    const row = Math.floor(index / 10);
    const col = index % 10;
    const x = 8.5 + row * 70;
    const y = 185 - (side === 'back' ? 9 - col : col) * 20;
    const image = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(side === 'back' ? label.backSvg : label.frontSvg)}`;
    const imageId = `sheet-${sheet}-${side}-label-${index}`;
    return `<g class="sheet-preview-label" data-label-index="${index}" tabindex="0" role="img" aria-label="Certificate ${esc(label.cert)}, ${side}"><image id="${imageId}" x="${x}" y="${y}" width="70" height="20" href="${esc(image)}" /><use class="sheet-preview-magnified" href="#${imageId}" /></g>`;
  }).join('');
  return `<figure class="sheet-page"><figcaption>Sheet ${sheet} · ${side}</figcaption><svg class="sheet-page-image" viewBox="0 0 297 210" aria-label="Sheet ${sheet} ${side}"><image href="${esc(background)}" width="210" height="297" transform="translate(0 210) rotate(-90)" />${items}</svg></figure>`;
}

function initializeLabelHighlight(content) {
  const highlight = target => {
    const item = target.closest?.('[data-label-index]');
    content.querySelectorAll('.sheet-preview-label.is-active').forEach(label => label.classList.remove('is-active'));
    if (!item) return;
    item.closest('.sheet-preview-pair').querySelectorAll(`[data-label-index="${item.dataset.labelIndex}"]`).forEach(label => { label.classList.add('is-active'); label.parentNode.append(label); });
  };
  content.addEventListener('pointerover', event => highlight(event.target));
  content.addEventListener('pointerout', event => { if (!event.relatedTarget?.closest?.('[data-label-index]')) highlight(event.relatedTarget || content); });
  content.addEventListener('focusin', event => highlight(event.target));
  content.addEventListener('focusout', event => { if (!event.relatedTarget?.closest?.('[data-label-index]')) highlight(event.relatedTarget || content); });
}

export function initializeSheetPreview(content) {
  initializeLabelHighlight(content);
  const nav = content.querySelector('.sheet-pagination');
  if (!nav) return;
  nav.addEventListener('click', event => {
    const button = event.target.closest('[data-sheet-index]');
    if (!button || button.hasAttribute('aria-current')) return;
    const pacman = nav.querySelector('.sheet-pacman');
    const from = pacman.getBoundingClientRect();
    nav.querySelector('[aria-current]').removeAttribute('aria-current');
    button.setAttribute('aria-current', 'page');
    button.append(pacman);
    const to = pacman.getBoundingClientRect();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      pacman.animate([{transform: `translate(${from.left - to.left}px, 0)`}, {transform: 'translate(0, 0)'}], {duration: 250, easing: 'linear'});
    }
    content.querySelectorAll('.sheet-preview-pair').forEach((pair, index) => { pair.hidden = index !== Number(button.dataset.sheetIndex); });
  });
}
