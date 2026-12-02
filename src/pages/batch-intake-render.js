import {batchReady, batchSaveHint} from './batch-intake-validation.js';
import {batchItemMarkup} from './batch-intake-view.js';
import {mountBatchCatalogs, unmountBatchCatalogs} from './batch-intake-catalog.js';
import {dropdown} from '../components/dropdown.js';
import {updateProgressBar} from '../components/progress-bar.js';

export function renderBatch(state, openId, selected, filter) {
  const root = document.querySelector('#batch-items');
  if (!root) return;
  const items = state.cards;
  const unsaved = items.filter(item => item.saveStatus !== 'saved');
  const selectable = new Set(unsaved.map(item => item.id));
  for (const id of selected) if (!selectable.has(id)) selected.delete(id);
  document.querySelector('#batch-workspace').hidden = !items.length;
  document.querySelector('[data-front-drop]').classList.toggle('is-empty', !items.length);
  document.querySelector('.batch-upload-steps').hidden = Boolean(items.length);
  renderUploadGuidance(items.length, state.remainingSlots, state.vault, state.vaultSlots);
  const groups = {
    all: items,
    review: unsaved.filter(item => item.saveStatus === 'draft' && !item.validationError && item.readingStatus === 'review'),
    failed: unsaved.filter(item => item.readingStatus === 'failed' || item.validationError || item.saveStatus === 'images_pending'),
    saved: items.filter(item => item.saveStatus === 'saved')
  };
  const visible = groups[filter];
  unmountBatchCatalogs();
  root.innerHTML = visible.map(item => batchItemMarkup(item, state.images, items.indexOf(item), item.id === openId, selected.has(item.id), state.items)).join('');
  mountBatchCatalogs(root);
  document.querySelector('#batch-empty').hidden = Boolean(visible.length);
  document.querySelector('#batch-count').textContent = `(${items.length})`;
  const picker = document.querySelector('#batch-picker');
  if (items.length) document.querySelector('#batch-heading-details').append(picker);
  else document.querySelector('#batch-workspace').before(picker);
  picker.innerHTML = state.batches.length > 1 ? dropdown({id:'batch-switch', label:'Open batch', value:state.batch.id,
    options:state.batches.map(batch => [batch.id, `Batch from ${new Date(batch.createdAt * 1000).toLocaleString()}`])}) : '';
  const count = status => items.filter(item => item.readingStatus === status).length;
  const identifyButton = document.querySelector('[data-batch-action="identify-all"]');
  const starting = items.some(item => item.identifyPending);
  const busy = starting || items.some(item => ['queued','reading'].includes(item.readingStatus));
  const eligible = items.some(item => item.saveStatus === 'draft' && ['idle','failed'].includes(item.readingStatus) && state.images.some(image => image.itemId === item.id && image.side === 'front'));
  identifyButton.disabled = busy || !eligible;
  identifyButton.textContent = starting ? 'Starting…' : count('reading') ? 'Analyzing…' : count('queued') ? 'In queue…' : 'Identify cards';
  const saved = items.filter(item => item.saveStatus === 'saved').length;
  const attention = groups.failed.length;
  document.querySelector('#batch-summary').textContent = `${saved} saved · ${groups.review.length} to review · ${attention} need attention`;
  const withFront = items.filter(item => state.images.some(image => image.itemId === item.id && image.side === 'front'));
  const identified = withFront.filter(item => item.readingStatus === 'review').length, total = withFront.length;
  document.querySelector('#batch-progress-text').textContent = `${Math.min(identified,total)} / ${total} · ${count('reading')} analyzing · ${count('queued')} in queue`;
  updateProgressBar(document.querySelector('#batch-progress'), Math.min(identified,total), total);
  document.querySelectorAll('[data-batch-filter]').forEach(button => {
    const key = button.dataset.batchFilter;
    button.setAttribute('aria-pressed', String(key === filter));
    button.querySelector('span').textContent = `(${groups[key].length})`;
  });
  const selectAll = document.querySelector('#batch-select-all');
  selectAll.disabled = !unsaved.length;
  selectAll.dataset.ids = unsaved.map(item => item.id).join(' ');
  renderBatchSelection(selected);
}

function renderUploadGuidance(cardCount, remaining, vault, vaultSlots) {
  const zone = document.querySelector('[data-front-drop]');
  zone.querySelector('[data-front-title]').textContent = cardCount ? 'Add more front images' : 'Add front images';
  zone.querySelector('[data-front-description]').textContent = remaining
    ? cardCount ? 'Click or drop more front images to add cards to this batch.' : 'Click to choose files or drag them here. Each front image starts a new card.'
    : vault?.remaining === 0 ? 'Your vault is full. Redeem a code or invite a friend to add more cards.'
      : 'Remove a draft to make room for another card.';
  zone.querySelector('[data-front-capacity]').textContent = cardCount
    ? `${remaining} ${remaining === 1 ? 'image' : 'images'} remaining`
    : `Up to ${remaining} images per batch.`;
  if (Number.isFinite(vaultSlots)) zone.querySelector('[data-front-capacity]').textContent +=
    ` · Vault: ${vault.used} / ${vault.capacity} cards`;
  zone.querySelector('input').disabled = !remaining;
  zone.querySelector('.batch-upload-label').setAttribute('aria-disabled', String(!remaining));
}

export function renderBatchSelection(selected) {
  const selectAll = document.querySelector('#batch-select-all');
  const ids = selectAll.dataset.ids?.split(' ').filter(Boolean) || [];
  selectAll.checked = ids.length > 0 && selected.size === ids.length;
  selectAll.indeterminate = selected.size > 0 && !selectAll.checked;
  document.querySelectorAll('[data-batch-select]').forEach(input => {
    input.checked = selected.has(input.closest('[data-batch-item]').dataset.batchItem);
  });
  document.querySelectorAll('[data-batch-action="remove-selected"], [data-batch-action="save-selected"]').forEach(button => {
    button.disabled = !selected.size;
  });
  document.querySelector('#batch-selected-count').textContent = `${selected.size} selected`;
  document.querySelector('.batch-bulk').classList.toggle('has-selection', selected.size > 0);
}

export function confirmBatch(title, description, action = 'Continue') {
  const dialog = document.querySelector('#batch-confirm');
  dialog.querySelector('#batch-confirm-title').textContent = title;
  dialog.querySelector('#batch-confirm-description').textContent = description;
  dialog.querySelector('[data-batch-confirm="accept"]').textContent = action;
  return new Promise(resolve => {
    const click = event => {const choice = event.target.closest('[data-batch-confirm]'); if (choice) dialog.close(choice.dataset.batchConfirm);};
    const close = () => {dialog.removeEventListener('click', click); resolve(dialog.returnValue === 'accept');};
    dialog.returnValue = 'cancel'; dialog.addEventListener('click', click); dialog.addEventListener('close', close, {once:true}); dialog.showModal();
  });
}

export function updateBatchSaveControls(state) {
  document.querySelectorAll('[data-batch-item]').forEach(card => {
    const item = state.item(card.dataset.batchItem);
    if (!item || item.saveStatus === 'saved') return;
    const hint = item.validationError || batchSaveHint(item, state.items, state.images);
    card.querySelectorAll('[data-batch-action="save"]').forEach(button => {button.disabled = !batchReady(item, state.items, state.images);});
    const tooltipHint = batchReady(item, state.items, state.images) ? '' : hint;
    card.querySelectorAll('[data-batch-tooltip]').forEach(tooltip => {tooltip.textContent = tooltipHint; tooltip.hidden = !tooltipHint;});
    const message = card.querySelector('[data-batch-save-hint]');
    message.textContent = hint; message.hidden = !hint;
  });
}
